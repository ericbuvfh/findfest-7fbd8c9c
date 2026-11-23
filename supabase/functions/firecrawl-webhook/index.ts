import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const MAX_PAYLOAD_BYTES = 2_000_000;
const MAX_EVENTS_PER_WEBHOOK = 10;

async function readBoundedJson(req: Request): Promise<any> {
  const declaredLength = Number(req.headers.get("content-length") || 0);
  if (declaredLength > MAX_PAYLOAD_BYTES) throw new Error("Webhook payload too large");
  const reader = req.body?.getReader();
  if (!reader) return {};

  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_PAYLOAD_BYTES) {
      await reader.cancel();
      throw new Error("Webhook payload too large");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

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
    const payload = await readBoundedJson(req);
    console.log("Firecrawl webhook payload:", JSON.stringify(payload).slice(0, 500));

    // Try multiple shapes from Firecrawl
    const raw: any[] =
      payload?.data?.events ||
      payload?.events ||
      payload?.data?.data ||
      payload?.data ||
      (Array.isArray(payload) ? payload : []);
    const allEvents: any[] = Array.isArray(raw) ? raw : [];
    const events = allEvents.slice(0, MAX_EVENTS_PER_WEBHOOK);
    if (allEvents.length > events.length) console.warn(`Webhook result capped at ${MAX_EVENTS_PER_WEBHOOK} events`);

    if (payload?.firecrawl_job_id || payload?.id) {
      await supabase
        .from("scrape_jobs")
        .update({
          status: payload?.status === "failed" ? "failed" : "completed",
          total_found: allEvents.length,
        })
        .eq("firecrawl_job_id", payload?.firecrawl_job_id || payload?.id);
    }

    let inserted = 0;
    let reelsInserted = 0;
    const REEL_RE = /https?:\/\/(?:www\.)?instagram\.com\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/gi;
    for (const e of events) {
      const source_url = pick(e, ["url", "source_url", "metadata.sourceURL", "metadata.url"]);
      if (!/^https?:\/\//i.test(source_url) || source_url.length > 2048) continue;

      // Extract IG reel links and persist them
      const links = Array.isArray(e?.links) ? e.links.slice(0, 20).filter((link: unknown) => typeof link === "string").map((link: string) => link.slice(0, 2048)) : [];
      const haystack = [source_url, ...links, String(e?.markdown || "").slice(0, 4000), String(e?.description || "").slice(0, 1000)].join("\n");
      const reels = new Set<string>();
      let m;
      while ((m = REEL_RE.exec(haystack)) !== null) {
        reels.add(`https://www.instagram.com/reel/${m[1]}/`);
        if (reels.size >= 2) break;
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
    const tooLarge = e instanceof Error && e.message === "Webhook payload too large";
    return new Response(JSON.stringify({ error: tooLarge ? e.message : "Webhook processing failed" }), {
      status: tooLarge ? 413 : 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});