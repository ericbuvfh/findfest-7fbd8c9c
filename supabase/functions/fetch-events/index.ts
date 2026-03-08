const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const PREDICTHQ_API_KEY = Deno.env.get('PREDICTHQ_API_KEY');
    if (!PREDICTHQ_API_KEY) {
      throw new Error('PREDICTHQ_API_KEY is not configured');
    }

    const url = new URL(req.url);
    const category = url.searchParams.get('category') || 'concerts,festivals,community,performing-arts,sports';
    const limit = url.searchParams.get('limit') || '20';
    const country = url.searchParams.get('country') || 'KE';

    // Fetch upcoming events from PredictHQ
    const today = new Date().toISOString().split('T')[0];
    const apiUrl = `https://api.predicthq.com/v1/events/?category=${category}&country=${country}&start.gte=${today}&limit=${limit}&sort=start&state=active`;

    const response = await fetch(apiUrl, {
      headers: {
        'Authorization': `Bearer ${PREDICTHQ_API_KEY}`,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`PredictHQ API error [${response.status}]: ${errBody}`);
    }

    const data = await response.json();

    // Normalize to FindFest event format
    const events = (data.results || []).map((e: any) => ({
      id: `phq-${e.id}`,
      title: e.title,
      description: e.description || '',
      date: e.start ? new Date(e.start).toLocaleDateString('en-KE', { month: 'short', day: 'numeric' }) : '',
      time: e.start ? new Date(e.start).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }) : '',
      location: e.entities?.[0]?.name || e.location?.[1] ? `${e.location[1].toFixed(2)}, ${e.location[0].toFixed(2)}` : 'TBA',
      category: mapCategory(e.category),
      price: 'See details',
      image_url: null,
      is_live: e.state === 'active' && new Date(e.start) <= new Date(),
      going_count: e.phq_attendance || 0,
      interested_count: 0,
      organizer_name: e.entities?.[0]?.name || 'Event Organizer',
      source: 'predicthq',
    }));

    return new Response(JSON.stringify({ events, count: data.count || 0 }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('fetch-events error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message, events: [] }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function mapCategory(phqCategory: string): string {
  const map: Record<string, string> = {
    'concerts': 'Concert',
    'festivals': 'Music',
    'performing-arts': 'Concert',
    'community': 'Community',
    'sports': 'Sports',
    'conferences': 'Seminar',
    'expos': 'Seminar',
  };
  return map[phqCategory] || 'Community';
}
