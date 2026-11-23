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
    const PREDICTHQ_API_KEY = Deno.env.get("PREDICTHQ_API_KEY");
    if (!PREDICTHQ_API_KEY) {
      return jsonResponse({
        error: "PREDICTHQ_API_KEY is not configured",
        events: [],
        count: 0,
      });
    }

    const url = new URL(req.url);
    const defaultCategory = "concerts,festivals,community,performing-arts,sports";
    const requestedCategories = (url.searchParams.get("category") || defaultCategory)
      .split(",")
      .map((value) => value.trim().slice(0, 32))
      .filter(Boolean)
      .slice(0, 8);
    const category = requestedCategories.join(",") || defaultCategory;
    const requestedLimit = Number.parseInt(url.searchParams.get("limit") || "20", 10);
    const limit = Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 20) : 20;
    const requestedCountry = (url.searchParams.get("country") || "KE").toUpperCase();
    const country = /^[A-Z]{2}$/.test(requestedCountry) ? requestedCountry : "KE";

    const today = new Date().toISOString().split("T")[0];
    const apiUrl = new URL("https://api.predicthq.com/v1/events/");
    apiUrl.searchParams.set("category", category);
    apiUrl.searchParams.set("country", country);
    apiUrl.searchParams.set("start.gte", today);
    apiUrl.searchParams.set("limit", String(limit));
    apiUrl.searchParams.set("sort", "start");
    apiUrl.searchParams.set("state", "active");

    const response = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${PREDICTHQ_API_KEY}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(12_000),
    });

    const rawText = await response.text();

    if (!response.ok) {
      return jsonResponse({
        error: `PredictHQ API error [${response.status}]: ${rawText.slice(0, 500)}`,
        events: [],
        count: 0,
      });
    }

    let data: any;
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      return jsonResponse({
        error: "PredictHQ returned invalid JSON",
        events: [],
        count: 0,
      });
    }

    const events = (data.results || []).slice(0, limit).map((e: any) => ({
      id: `phq-${e.id}`,
      title: e.title,
      description: e.description || "",
      date: e.start
        ? new Date(e.start).toLocaleDateString("en-KE", {
            month: "short",
            day: "numeric",
          })
        : "",
      time: e.start
        ? new Date(e.start).toLocaleTimeString("en-KE", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "",
      location:
        e.entities?.[0]?.name ||
        (e.location?.[1]
          ? `${e.location[1].toFixed(2)}, ${e.location[0].toFixed(2)}`
          : "TBA"),
      category: mapCategory(e.category),
      price: "See details",
      image_url: null,
      is_live: e.state === "active" && new Date(e.start) <= new Date(),
      going_count: e.phq_attendance || 0,
      interested_count: 0,
      organizer_name: e.entities?.[0]?.name || "Event Organizer",
      source: "predicthq",
    }));

    return jsonResponse({ events, count: data.count || 0 });
  } catch (error) {
    console.error("fetch-events error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error: message, events: [], count: 0 });
  }
});

function mapCategory(phqCategory: string): string {
  const map: Record<string, string> = {
    concerts: "Concert",
    festivals: "Music",
    "performing-arts": "Concert",
    community: "Community",
    sports: "Sports",
    conferences: "Seminar",
    expos: "Seminar",
  };
  return map[phqCategory] || "Community";
}
