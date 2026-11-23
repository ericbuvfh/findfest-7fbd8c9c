const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const jsonResponse = (payload: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const parseJsonIfPossible = async (res: Response, label: string) => {
  const text = await res.text();

  if (!res.ok) {
    console.warn(`${label} upstream error [${res.status}]`, text.slice(0, 200));
    return null;
  }

  try {
    return text ? JSON.parse(text) : null;
  } catch {
    console.warn(`${label} returned non-JSON payload`, text.slice(0, 200));
    return null;
  }
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const requestedLimit = Number.parseInt(url.searchParams.get("limit") || "15", 10);
    const limit = Number.isFinite(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 15) : 15;

    const leagueUrl =
      "https://www.thesportsdb.com/api/v1/json/1/eventsnextleague.php?id=4328";

    const leagueRes = await fetch(leagueUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12_000),
    });

    const leagueData = await parseJsonIfPossible(leagueRes, "TheSportsDB");

    const rawEvents = [...(leagueData?.events || [])];

    const seen = new Set<string>();
    const events = rawEvents
      .filter((e: any) => {
        if (!e?.idEvent || seen.has(e.idEvent)) return false;
        seen.add(e.idEvent);
        return true;
      })
      .slice(0, limit)
      .map((e: any) => ({
        id: `sdb-${e.idEvent}`,
        title: e.strEvent || "Sports Event",
        description: e.strDescriptionEN || e.strEvent || "",
        date: e.dateEvent || "",
        time: e.strTime ? e.strTime.substring(0, 5) : "TBA",
        location: e.strVenue || e.strCity || e.strCountry || "TBA",
        category: "Sports",
        price: "See details",
        image_url: e.strThumb || e.strBanner || null,
        is_live: false,
        going_count: 0,
        interested_count: 0,
        organizer_name: e.strLeague || "Sports League",
        source: "thesportsdb",
      }));

    return jsonResponse({ events });
  } catch (error) {
    console.error("fetch-sports error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error: message, events: [] });
  }
});
