const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const jsonResponse = (payload: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const MEDIASTACK_API_KEY = Deno.env.get("MEDIASTACK_API_KEY");
    if (!MEDIASTACK_API_KEY) {
      return jsonResponse({
        error: "MEDIASTACK_API_KEY is not configured",
        articles: [],
      });
    }

    const url = new URL(req.url);
    const keywords = (url.searchParams.get("keywords") || "events,concert,festival,sports,party").slice(0, 160);
    const requestedLimit = Number.parseInt(url.searchParams.get("limit") || "10", 10);
    const limit = Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 20) : 10;
    const requestedCountries = (url.searchParams.get("countries") || "ke,us,gb")
      .toLowerCase()
      .split(",")
      .filter((code) => /^[a-z]{2}$/.test(code))
      .slice(0, 5);
    const countries = requestedCountries.length ? requestedCountries.join(",") : "ke,us,gb";

    const apiUrl = new URL("https://api.mediastack.com/v1/news");
    apiUrl.searchParams.set("access_key", MEDIASTACK_API_KEY);
    apiUrl.searchParams.set("keywords", keywords);
    apiUrl.searchParams.set("countries", countries);
    apiUrl.searchParams.set("limit", String(limit));
    apiUrl.searchParams.set("sort", "published_desc");
    apiUrl.searchParams.set("languages", "en");

    const response = await fetch(apiUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12_000),
    });

    const rawText = await response.text();

    if (!response.ok) {
      return jsonResponse({
        error: `Mediastack API error [${response.status}]: ${rawText.slice(0, 500)}`,
        articles: [],
      });
    }

    let data: any;
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      return jsonResponse({
        error: "Mediastack returned invalid JSON",
        articles: [],
      });
    }

    if (data.error) {
      return jsonResponse({
        error: `Mediastack error: ${JSON.stringify(data.error)}`,
        articles: [],
      });
    }

    const articles = (data.data || []).slice(0, limit).map((a: any, i: number) => ({
      id: `news-${i}-${Date.now()}`,
      title: a.title || "News",
      description: a.description || "",
      url: a.url,
      image: a.image || null,
      source: a.source || "News",
      published_at: a.published_at,
      category: a.category || "general",
    }));

    return jsonResponse({ articles });
  } catch (error) {
    console.error("fetch-news error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error: message, articles: [] });
  }
});
