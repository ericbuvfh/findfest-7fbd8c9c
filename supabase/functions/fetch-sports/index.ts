const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const sport = url.searchParams.get('sport') || 'Soccer';
    const limit = parseInt(url.searchParams.get('limit') || '15');

    // TheSportsDB free tier uses key "1"
    const apiUrl = `https://www.thesportsdb.com/api/v1/json/1/eventsnextleague.php?id=4328`;

    // Also fetch by sport search for more variety
    const searchUrl = `https://www.thesportsdb.com/api/v1/json/1/searchevents.php?e=${encodeURIComponent(sport)}&s=2025-2026`;

    const [leagueRes, searchRes] = await Promise.all([
      fetch(apiUrl),
      fetch(searchUrl),
    ]);

    const leagueData = await leagueRes.json();
    const searchData = await searchRes.json();

    const rawEvents = [
      ...(leagueData.events || []),
      ...(searchData.event || []),
    ];

    // Deduplicate by id
    const seen = new Set<string>();
    const events = rawEvents
      .filter((e: any) => {
        if (seen.has(e.idEvent)) return false;
        seen.add(e.idEvent);
        return true;
      })
      .slice(0, limit)
      .map((e: any) => ({
        id: `sdb-${e.idEvent}`,
        title: e.strEvent || 'Sports Event',
        description: e.strDescriptionEN || e.strEvent || '',
        date: e.dateEvent || '',
        time: e.strTime ? e.strTime.substring(0, 5) : 'TBA',
        location: e.strVenue || e.strCity || e.strCountry || 'TBA',
        category: 'Sports',
        price: 'See details',
        image_url: e.strThumb || e.strBanner || null,
        is_live: false,
        going_count: 0,
        interested_count: 0,
        organizer_name: e.strLeague || 'Sports League',
        source: 'thesportsdb',
      }));

    return new Response(JSON.stringify({ events }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('fetch-sports error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message, events: [] }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
