const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const MEDIASTACK_API_KEY = Deno.env.get('MEDIASTACK_API_KEY');
    if (!MEDIASTACK_API_KEY) {
      throw new Error('MEDIASTACK_API_KEY is not configured');
    }

    const url = new URL(req.url);
    const keywords = url.searchParams.get('keywords') || 'events,concert,festival,sports,party';
    const limit = url.searchParams.get('limit') || '10';
    const countries = url.searchParams.get('countries') || 'ke,us,gb';

    const apiUrl = `http://api.mediastack.com/v1/news?access_key=${MEDIASTACK_API_KEY}&keywords=${encodeURIComponent(keywords)}&countries=${countries}&limit=${limit}&sort=published_desc&languages=en`;

    const response = await fetch(apiUrl);

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Mediastack API error [${response.status}]: ${errBody}`);
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(`Mediastack error: ${JSON.stringify(data.error)}`);
    }

    const articles = (data.data || []).map((a: any, i: number) => ({
      id: `news-${i}-${Date.now()}`,
      title: a.title || 'News',
      description: a.description || '',
      url: a.url,
      image: a.image || null,
      source: a.source || 'News',
      published_at: a.published_at,
      category: a.category || 'general',
    }));

    return new Response(JSON.stringify({ articles }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('fetch-news error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message, articles: [] }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
