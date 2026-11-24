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
              { role: "system", content: `Write a natural social-media caption for FindFest about ${category}. Sound like a real person sharing something interesting—not an AI news summarizer, blog writer, corporate account, or news anchor. Get to the interesting detail quickly, use everyday language, and vary the voice and structure between posts so the feed feels like different people wrote it.

Adapt to the content: memes should be playful and relatable without explaining the joke; sports should carry the moment's excitement or surprise without sounding like a journalist; entertainment should share the update and why it matters; movies and TV can be a quick discovery or recommendation, not always a review; technology and gaming should be curious and conversational. Do not invent opinions, reactions, quotes, personal experiences, or facts that are not supported by the supplied material.

Vary length naturally. A simple meme or update may need one punchy sentence; other posts may use two sentences, or three to four when context genuinely matters. Occasionally write longer only when the story needs it. Do not force a fixed sentence or word count, repeat the headline, overexplain, or add filler, an unnecessary introduction, conclusion, or call to action.

Use 0–4 relevant emojis when they fit the mood; sometimes use none. Do not always start or end with an emoji, place one after every sentence, or repeat the same emoji pattern. Add 0–3 relevant hashtags only when they help, at the end; hashtags are optional and must not be forced.

Avoid these clichés and repetitive hooks: "If your to-do list is looking...", "This is your sign to...", "Honestly...", "It's basically...", "Whether you're...", "It's one of those moments...", "We found a massive collection...", "Stop scrolling...", "Who else...", "Not gonna lie...", "You won't believe...", "This isn't just...", "Perfect for those of us...", "It's giving...", and "Let that sink in." Do not make every caption a question, start every caption the same way, or follow a fixed template.

Return only the caption: no heading, markdown formatting, source URL, or phrases like "Source:" or "according to".` },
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
