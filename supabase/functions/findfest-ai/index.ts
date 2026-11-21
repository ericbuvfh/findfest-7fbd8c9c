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
  for (const [rawCat, query] of Object.entries(CATEGORIES)) {
    const category = rawCat.trim();
    try {
      const r = await fetch("https://api.firecrawl.dev/v2/search", {
        method: "POST",
        headers: { Authorization: `Bearer ${FC}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query, limit: 10, tbs: period, scrapeOptions: { formats: ["markdown"], onlyMainContent: true } }),
      });
      if (!r.ok) { errors.push(`${category}: ${r.status} ${await r.text()}`); continue; }
      const results: any[] = (await r.json())?.data?.web ?? [];
      for (const it of results) {
        if (!it?.url) continue;
        const { data: dup } = await db.from("events").select("id").eq("ticket_link", it.url).limit(1);
        if (dup?.length) continue;
        const image = it.metadata?.ogImage || it.metadata?.["og:image"] || null;
        if (!image || !/^https?:/.test(image) || BAD_IMG.test(image)) continue;
        // AI image checker: keep only real photos / meme images, reject logos, plain text cards and name graphics.
        if (AI) {
          try {
            const chk = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
              method: "POST",
              headers: { Authorization: `Bearer ${AI}`, "Content-Type": "application/json" },
              body: JSON.stringify({
                model: "google/gemini-3-flash-preview",
                messages: [{ role: "user", content: [
                  { type: "text", text: "Is this a real photo, scene, screenshot, anime still or meme image? Answer NO if it is mainly a logo, brand mark, website name, plain text card, icon, or blank/generic graphic. Reply with only YES or NO." },
                  { type: "image_url", image_url: { url: image } },
                ] }],
              }),
            });
            if (!chk.ok) continue;
            const verdict = String((await chk.json())?.choices?.[0]?.message?.content || "").trim().toUpperCase();
            if (!verdict.startsWith("YES")) continue;
          } catch { continue; }
        }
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
