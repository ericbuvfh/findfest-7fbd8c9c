import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const key = Deno.env.get('LOVABLE_API_KEY');
    if (!key) {
      return new Response(JSON.stringify({ error: 'AI is not configured' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json().catch(() => null);
    const image = body?.image;
    if (typeof image !== 'string' || !image.startsWith('data:image/')) {
      return new Response(JSON.stringify({ error: 'Send { image: "data:image/...;base64,..." }' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (image.length > 5 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: 'Image is too large to scan' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const today = new Date().toISOString().split('T')[0];
    const categories = [
      'Music', 'Party', 'Concert', 'Community', 'Seminar', 'Gaming',
      'Wedding', 'Birthday', 'Church', 'Rap', 'Open Mic', 'Get-together',
      'Date Night', 'Fundraising', 'Baby Shower', 'Sports',
    ];

    const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Lovable-API-Key': key },
      body: JSON.stringify({
        model: 'google/gemini-3.7-flash',
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              `You read event posters and extract structured details. Today is ${today}. ` +
              `Return ONLY JSON with keys: title, description, date, endDate, time, location, venueDescription, category, pricing, price, phone, ticketLink. ` +
              `title: the event name in CAPITALS (max 80 chars). ` +
              `description: a 200-250 character summary written from what the poster shows (line-ups, hosts, offers, dress code). ` +
              `date/endDate: YYYY-MM-DD, or "" if unknown. If a year is missing, choose the next occurrence on or after today. Never return a past date. ` +
              `time: 24h HH:MM or "". location: venue plus city. venueDescription: extra venue/entry notes or "". ` +
              `category: exactly one of ${categories.join(', ')}. ` +
              `pricing: "free" or "paid". price: the numeric amount(s) in KSh as plain text, or "" when free. ` +
              `phone: any contact phone on the poster or "". ticketLink: any ticket URL/website on the poster or "".`,
          },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Extract the event details from this poster.' },
              { type: 'image_url', image_url: { url: image } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!res.ok) {
      const text = await res.text();
      return new Response(JSON.stringify({ error: text || 'AI request failed' }), {
        status: res.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content ?? '{}';
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      const match = String(raw).match(/\{[\s\S]*\}/);
      if (match) parsed = JSON.parse(match[0]);
    }

    return new Response(JSON.stringify({ fields: parsed }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
