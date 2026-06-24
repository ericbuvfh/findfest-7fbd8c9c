import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;

const supabase = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!FIRECRAWL_API_KEY) {
      return new Response(JSON.stringify({ error: "FIRECRAWL_API_KEY missing" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { query, limit = 10 } = await req.json();
    if (!query || typeof query !== "string") {
      return new Response(JSON.stringify({ error: "query required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const webhookUrl = `${SUPABASE_URL}/functions/v1/firecrawl-webhook`;

    // Use Firecrawl v2 search with scrape
    const fcRes = await fetch("https://api.firecrawl.dev/v2/search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        limit,
        scrapeOptions: { formats: ["markdown", "links"], onlyMainContent: true },
      }),
    });
    const fcData = await fcRes.json();
    if (!fcRes.ok) {
      return new Response(JSON.stringify({ error: fcData?.error || "Firecrawl error", details: fcData }), {
        status: fcRes.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Synchronous result shape: { success, data: { web: [...] } } or { data: [...] }
    const results: any[] = fcData?.data?.web || fcData?.data || [];

    // Log job
    const { data: job } = await supabase.from("scrape_jobs").insert({
      query, status: "completed", total_found: results.length,
    }).select().single();

    // Insert results — split between Instagram reels and general scraped events
    const REEL_RE = /https?:\/\/(?:www\.)?instagram\.com\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/gi;
    let inserted = 0;
    let reelsInserted = 0;
    for (const r of results) {
      const source_url = r?.url || r?.metadata?.sourceURL;
      if (!source_url) continue;

      // Collect any IG reel links from the result (url itself + scraped links)
      const haystack = [source_url, ...(r?.links || []), r?.markdown || "", r?.description || ""].join("\n");
      const reelMatches = new Set<string>();
      let m;
      while ((m = REEL_RE.exec(haystack)) !== null) {
        reelMatches.add(`https://www.instagram.com/reel/${m[1]}/`);
      }
      for (const reel_url of reelMatches) {
        const { error: reelErr } = await supabase.from("instagram_reels").upsert({
          reel_url,
          thumbnail_url: r?.metadata?.ogImage || null,
          caption: (r?.title || r?.metadata?.title || "").slice(0, 500),
          source_url,
          scraped_query: query,
        }, { onConflict: "reel_url" });
        if (!reelErr) reelsInserted++;
      }

      const { data: existing } = await supabase.from("scraped_events").select("id").eq("source_url", source_url).maybeSingle();
      if (existing) continue;
      const { error } = await supabase.from("scraped_events").insert({
        title: r?.title || r?.metadata?.title || "Untitled Event",
        description: (r?.description || r?.metadata?.description || r?.markdown || "").slice(0, 500),
        date: null,
        location: "",
        image_url: r?.metadata?.ogImage || "",
        ticket_link: source_url,
        source_url,
        status: "approved",
      });
      if (!error) inserted++;
    }

    return new Response(JSON.stringify({ ok: true, found: results.length, inserted, reelsInserted, job_id: job?.id, webhookUrl }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});