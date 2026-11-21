// FindFest AI: searches the web with Firecrawl, writes original posts with AI, publishes them as the FindFest AI account.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const CATEGORIES: Record<string, string> = {
  "Memes": "viral memes trending this week 9GAG Pubity Kenyan Twitter memes internet culture",
  "Kenya & Africa": "trending Kenya Nairobi viral moments celebrities this week",
  "Sports": "football transfer news Premier League Harambee Stars viral moments 433 ESPN FC",
  "Music": "afrobeats gengetone hip-hop new releases celebrity music news Complex Daily Loud",
  "Gaming": "gaming esports news trending Dexerto IGN",
  "Entertainment": "movies TV series trailers DiscussingFilm Netflix trending",
  "Anime": "anime manga news Crunchyroll trending",
  "Global Events": "biggest music festivals concerts world tours happening this week",
  "Technology": "viral AI tech news trending this week",
};

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const FC = Deno.env.get("FIRECRAWL_API_KEY");
  const AI = Deno.env.get("LOVABLE_API_KEY");
  if (!FC) return json({ error: "FIRECRAWL_API_KEY must be set" }, 500);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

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

  let period = "qdr:w";
  try { const b = await req.json(); if (["qdr:d", "qdr:w", "qdr:m"].includes(b?.period)) period = b.period; } catch { /* cron call */ }

  let published = 0; const errors: string[] = [];
  for (const [category, query] of Object.entries(CATEGORIES)) {
    try {
      const r = await fetch("https://api.firecrawl.dev/v2/search", {
        method: "POST",
        headers: { Authorization: `Bearer ${FC}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query, limit: 4, tbs: period, scrapeOptions: { formats: ["markdown"], onlyMainContent: true } }),
      });
      if (!r.ok) { errors.push(`${category}: ${r.status} ${await r.text()}`); continue; }
      const results: any[] = (await r.json())?.data?.web ?? [];
      for (const it of results) {
        if (!it?.url) continue;
        const { data: dup } = await db.from("events").select("id").eq("ticket_link", it.url).limit(1);
        if (dup?.length) continue;
        const snippet = String(it.markdown || it.description || "").slice(0, 3000);
        let caption = `${it.title}\n\n${it.description ?? ""}`.trim();
        if (AI && snippet) {
          const ai = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            headers: { Authorization: `Bearer ${AI}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              model: "google/gemini-3-flash-preview",
              messages: [
                { role: "system", content: `You are a real person posting on a social app (topic: ${category}). Write like an internet-native friend, not a news site: open with a hook, 2-3 short punchy sentences, a natural emoji or two, conversational. Summarize in your own words. No headings, no markdown, no links, no "source", no "according to". End with a blank line then exactly 2-3 hashtags.` },
                { role: "user", content: `Title: ${it.title}\n\n${snippet}` },
              ],
            }),
          });
          if (ai.ok) caption = (await ai.json())?.choices?.[0]?.message?.content?.trim() || caption;
        }
        const image = it.metadata?.ogImage || it.metadata?.["og:image"] || null;
        if (!image || !/^https?:/.test(image) || /placeholder|favicon|\.ico($|\?)|\.svg($|\?)|logo|og-home|default/i.test(image)) continue;
        const today = new Date().toISOString().slice(0, 10);
        const { error } = await db.from("events").insert({
          user_id: AUTHOR, title: String(it.title || category).slice(0, 200), description: caption.replace(/\n*\s*Source:.*$/is, "").replace(/^#{1,6}\s+/gm, "").trim(),
          category, date: today, time: "00:00:00", location: "", image_url: image, ticket_link: it.url, is_approved: true,
        });
        if (error) errors.push(`${category}: ${error.message}`); else published++;
      }
    } catch (e) { errors.push(`${category}: ${(e as Error).message}`); }
  }
  return json({ published, errors });
});
