// FindFest AI: searches the web with Firecrawl, writes original posts with AI, publishes them as the FindFest AI account.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const CATEGORIES: Record<string, string> = {
  "Memes": "funny memes today",
  "Memes ": "viral memes this week reddit",
  "Memes  ": "relatable memes trending twitter instagram",
  "Memes   ": "Kenyan memes trending",
  "Anime": "anime news trending this week",
  "Anime ": "new anime episode moments One Piece Jujutsu Kaisen Demon Slayer",
  "Movies": "new movie trailers released this week",
  "Movies ": "Netflix series trending this week",
  "News": "viral news today world",
  "News ": "Kenya trending news today",
  "Sports": "football viral moments this week",
  "Music": "afrobeats hip-hop new music news this week",
  "Gaming": "gaming news trending this week",
};
const BAD_IMG = /placeholder|favicon|\.ico($|\?)|\.svg($|\?)|logo|brand|badge|icon|avatar|sprite|banner|header|footer|og-home|default|share-image|social[-_]?card|watermark/i;
const MAX_TOPICS_PER_RUN = 3;
const MAX_SEARCH_RESULTS_PER_TOPIC = 5;
const MAX_IMAGE_REVIEWS_PER_RUN = 5;
const MAX_POSTS_PER_RUN = 4;
const REQUEST_TIMEOUT_MS = 12_000;
const AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const AI_MODEL = "google/gemini-3-flash-preview";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const FC = Deno.env.get("FIRECRAWL_API_KEY");
  const AI = Deno.env.get("LOVABLE_API_KEY");
  if (!FC) return json({ error: "FIRECRAWL_API_KEY must be set" }, 500);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({ error: "Supabase service configuration is missing" }, 500);
  const db = createClient(supabaseUrl, serviceRoleKey);

  // Find or create the FindFest AI account.
  let AUTHOR = Deno.env.get("FINDFEST_AI_USER_ID") || "";
  if (!AUTHOR) {
    const { data: existing } = await db.from("profiles").select("id").eq("username", "findfest_ai").maybeSingle();
    if (existing?.id) AUTHOR = existing.id;
    else {
      const { data: created, error: cErr } = await db.auth.admin.createUser({
        email: "ai@findfest.app",
        password: crypto.randomUUID() + crypto.randomUUID(),
        email_confirm: true,
        user_metadata: { full_name: "FindFest AI" },
      });
      if (cErr || !created?.user) return json({ error: `Could not create FindFest AI account: ${cErr?.message}` }, 500);
      AUTHOR = created.user.id;
    }
    await db.from("profiles").upsert({
      id: AUTHOR, username: "findfest_ai", full_name: "FindFest AI", is_verified: true,
      bio: "Discovering global festivals, trending memes, tech & world news automatically.",
    });
  }

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* scheduled calls can omit a body */ }
  const period = ["qdr:d", "qdr:w", "qdr:m"].includes(String(body.period)) ? String(body.period) : "qdr:w";
  const requestedRotation = Number(body.rotation);
  const rotation = Number.isSafeInteger(requestedRotation) && requestedRotation >= 0
    ? requestedRotation
    : Math.floor(Date.now() / (5 * 60_000));
  const topicEntries = Object.entries(CATEGORIES);
  const topicStart = (rotation * MAX_TOPICS_PER_RUN) % topicEntries.length;
  const selectedTopics = Array.from({ length: Math.min(MAX_TOPICS_PER_RUN, topicEntries.length) }, (_, index) =>
    topicEntries[(topicStart + index) % topicEntries.length],
  );
  const errors: string[] = [];

  // Keep every invocation bounded: scrolling can trigger this public function repeatedly.
  const searches = await Promise.all(selectedTopics.map(async ([rawCat, query]) => {
    const category = rawCat.trim();
    try {
      const response = await fetch("https://api.firecrawl.dev/v2/search", {
        method: "POST",
        headers: { Authorization: `Bearer ${FC}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query, limit: MAX_SEARCH_RESULTS_PER_TOPIC, tbs: period, scrapeOptions: { formats: ["markdown"], onlyMainContent: true } }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) {
        errors.push(`${category}: Firecrawl returned ${response.status}`);
        return [] as Array<{ category: string; item: any }>;
      }
      const results: any[] = (await response.json())?.data?.web ?? [];
      return results.map((item) => ({ category, item }));
    } catch (error) {
      errors.push(`${category}: ${error instanceof Error ? error.message : "Search failed"}`);
      return [] as Array<{ category: string; item: any }>;
    }
  }));

  const candidates = new Map<string, { category: string; item: any; image: string }>();
  for (const result of searches.flat()) {
    const { category, item } = result;
    const url = typeof item?.url === "string" ? item.url : "";
    const image = item?.metadata?.ogImage || item?.metadata?.["og:image"] || "";
    if (!url || !/^https?:\/\//i.test(url) || candidates.has(url)) continue;
    if (typeof image !== "string" || !/^https?:\/\//i.test(image) || BAD_IMG.test(image)) continue;
    candidates.set(url, { category, item, image });
  }

  let readyCandidates = [...candidates.entries()];
  if (readyCandidates.length) {
    const { data: existing, error: existingError } = await db
      .from("events")
      .select("ticket_link")
      .in("ticket_link", readyCandidates.map(([url]) => url));
    if (existingError) return json({ published: 0, errors: ["Could not check existing posts"] }, 500);
    const existingUrls = new Set((existing ?? []).map((row) => row.ticket_link));
    readyCandidates = readyCandidates.filter(([url]) => !existingUrls.has(url));
  }

  const toReview = readyCandidates.slice(0, MAX_IMAGE_REVIEWS_PER_RUN);
  const reviewed = await Promise.all(toReview.map(async ([url, candidate]) => {
    if (!AI) return { url, ...candidate, accepted: true };
    try {
      const response = await fetch(AI_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${AI}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: AI_MODEL,
          messages: [{ role: "user", content: [
            { type: "text", text: "Is this a real photo, scene, screenshot, anime still or meme image? Answer NO if it is mainly a logo, brand mark, website name, plain text card, icon, or blank/generic graphic. Reply with only YES or NO." },
            { type: "image_url", image_url: { url: candidate.image } },
          ] }],
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) return { url, ...candidate, accepted: false };
      const verdict = String((await response.json())?.choices?.[0]?.message?.content || "").trim().toUpperCase();
      return { url, ...candidate, accepted: verdict.startsWith("YES") };
    } catch {
      return { url, ...candidate, accepted: false };
    }
  }));

  const approved = reviewed.filter((candidate) => candidate.accepted).slice(0, MAX_POSTS_PER_RUN);
  const posts = await Promise.all(approved.map(async ({ url, category, item, image }) => {
    const snippet = String(item.markdown || item.description || "").slice(0, 3000);
    let caption = `${item.title || category}\n\n${item.description ?? ""}`.trim();
    if (AI && snippet) {
      try {
        const response = await fetch(AI_URL, {
          method: "POST",
          headers: { Authorization: `Bearer ${AI}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: AI_MODEL,
            messages: [
              { role: "system", content: `You are a real person posting on a social app (topic: ${category}). Write like an internet-native friend, not a news site: open with a hook, 2-3 short punchy sentences, a natural emoji or two, conversational. Summarize in your own words. No headings, no markdown, no links, no "source", no "according to". End with a blank line then exactly 2-3 hashtags.` },
              { role: "user", content: `Title: ${item.title}\n\n${snippet}` },
            ],
          }),
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (response.ok) caption = (await response.json())?.choices?.[0]?.message?.content?.trim() || caption;
      } catch { /* publish the source snippet if the rewrite service times out */ }
    }
    return {
      user_id: AUTHOR,
      title: String(item.title || category).slice(0, 200),
      description: caption.replace(/\n*\s*Source:.*$/is, "").replace(/^#{1,6}\s+/gm, "").trim(),
      category,
      date: new Date().toISOString().slice(0, 10),
      time: "00:00:00",
      location: "",
      image_url: image,
      ticket_link: url,
      is_approved: true,
    };
  }));

  let published = 0;
  if (posts.length) {
    const { error } = await db.from("events").insert(posts);
    if (error) errors.push(`Could not publish posts: ${error.message}`);
    else published = posts.length;
  }
  return json({ published, errors });
});
