import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

function pick(obj: any, keys: string[]): string {
  for (const k of keys) {
    const v = k.split(".").reduce((a, p) => (a ? a[p] : undefined), obj);
    if (typeof v === "string" && v.length) return v;
  }
  return "";
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const payload = await req.json();
    console.log("Firecrawl webhook payload:", JSON.stringify(payload).slice(0, 500));

    // Try multiple shapes from Firecrawl
    const raw: any[] =
      payload?.data?.events ||
      payload?.events ||
      payload?.data?.data ||
      payload?.data ||
      (Array.isArray(payload) ? payload : []);
    const events: any[] = Array.isArray(raw) ? raw : [];

    if (payload?.firecrawl_job_id || payload?.id) {
      await supabase
        .from("scrape_jobs")
        .update({
          status: payload?.status === "failed" ? "failed" : "completed",
          total_found: events.length,
        })
        .eq("firecrawl_job_id", payload?.firecrawl_job_id || payload?.id);
    }

    let inserted = 0;
    let reelsInserted = 0;
    const REEL_RE = /https?:\/\/(?:www\.)?instagram\.com\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/gi;
    for (const e of events) {
      const source_url = pick(e, ["url", "source_url", "metadata.sourceURL", "metadata.url"]);
      if (!source_url) continue;

      // Extract IG reel links and persist them
      const links = Array.isArray(e?.links) ? e.links : [];
      const haystack = [source_url, ...links, e?.markdown || "", e?.description || ""].join("\n");
      const reels = new Set<string>();
      let m;
      while ((m = REEL_RE.exec(haystack)) !== null) {
        reels.add(`https://www.instagram.com/reel/${m[1]}/`);
      }
      for (const reel_url of reels) {
        const { error: reelErr } = await supabase.from("instagram_reels").upsert({
          reel_url,
          thumbnail_url: pick(e, ["metadata.ogImage", "ogImage", "image"]) || null,
          caption: pick(e, ["title", "metadata.title"]).slice(0, 500),
          source_url,
        }, { onConflict: "reel_url" });
        if (!reelErr) reelsInserted++;
      }

      const { data: existing } = await supabase
        .from("scraped_events")
        .select("id")
        .eq("source_url", source_url)
        .maybeSingle();
      if (existing) continue;

      const title = pick(e, ["name", "title", "metadata.title"]) || "Untitled Event";
      const date = pick(e, ["date", "start_date", "startDate"]);
      const { error } = await supabase.from("scraped_events").insert({
        title,
        description: pick(e, ["description", "summary", "metadata.description"]),
        date: date || null,
        location: pick(e, ["location", "venue", "city"]),
        image_url: pick(e, ["image_url", "image", "ogImage", "metadata.ogImage"]),
        ticket_link: pick(e, ["ticket_link", "tickets", "url"]),
        source_url,
        status: "approved",
      });
      if (!error) inserted++;
      else console.error("Insert error:", error.message);
    }

    return new Response(JSON.stringify({ message: `Inserted ${inserted} events, ${reelsInserted} reels` }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("Webhook error", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});