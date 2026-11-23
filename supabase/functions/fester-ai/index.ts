import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const requestBody = await req.json().catch(() => ({}));
    const messages = Array.isArray(requestBody?.messages)
      ? requestBody.messages.slice(-20).map((message: any) => ({
        role: message?.role === "assistant" || message?.role === "system" ? message.role : "user",
        content: typeof message?.content === "string"
          ? message.content.slice(0, message?.role === "system" ? 500 : 2000)
          : "",
      })).filter((message: { content: string }) => message.content.trim())
      : [];
    if (!messages.length) {
      return new Response(JSON.stringify({ error: "Send a message to continue." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Fetch a snapshot of upcoming events from the database to ground the AI.
    let eventsContext = "";
    let eventsPayload: any[] = [];
    try {
      const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
      const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
      const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      const { data } = await sb
        .from("events_with_counts")
        .select("id,title,description,image_url,date,time,location,category,price,organizer_name,going_count")
        .eq("is_approved", true)
        .order("date", { ascending: true })
        .limit(20);
      if (data && data.length) {
        eventsPayload = data;
        eventsContext = `\n\nCURRENT LIVE EVENTS IN FINDFEST DATABASE (use these when users ask about events):\n${data
          .map((e: any, i: number) => `${i + 1}. ${e.title} — ${e.category} — ${e.date} ${e.time} @ ${e.location} (${e.price || "Free"})`)
          .join("\n")}\n\nWhen recommending events, ONLY use events from this list. Reference them by exact title.`;
      }
    } catch (err) {
      console.error("Could not load events context:", err);
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        max_tokens: 500,
        messages: [
          {
            role: "system",
            content: `You are Fester AI, the friendly and knowledgeable event assistant for FindFest — Kenya's premier event discovery app. You help users find events, plan outings, recommend activities, and answer questions about local events and entertainment in Kenya.

Key guidelines:
- Be enthusiastic, helpful, and concise
- Focus on events, entertainment, and social activities
- Suggest events by category (music, sports, tech, community, etc.)
- Help with event planning tips
- Be aware of Kenyan culture, cities, and popular venues
- Keep responses under 150 words unless the user asks for detail
- Use emojis sparingly but effectively
- When users ask about specific events, refer to the live events list below by exact title
- If no events match the request, say so honestly and suggest alternatives${eventsContext}`,
          },
          ...messages,
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Try again shortly." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await response.json();

    // If the user's last message is about events, attach matching event cards.
    const lastUser = [...messages].reverse().find((m: any) => m.role === "user");
    const text = (lastUser?.content || "").toLowerCase();
    const wantsEvents = /event|show|find|near|happening|weekend|tonight|recommend|music|sport|tech|party|concert/.test(text);
    let attachedEvents: any[] = [];
    if (wantsEvents && eventsPayload.length) {
      // simple keyword match against title/category/location
      const tokens = text.split(/[^a-z0-9]+/).filter((t: string) => t.length > 2);
      const scored = eventsPayload.map((e: any) => {
        const hay = `${e.title} ${e.category} ${e.location}`.toLowerCase();
        const score = tokens.reduce((s: number, t: string) => s + (hay.includes(t) ? 1 : 0), 0);
        return { e, score };
      });
      const matched = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).map((s) => s.e);
      attachedEvents = (matched.length ? matched : eventsPayload).slice(0, 4);
    }

    return new Response(JSON.stringify({ ...data, events: attachedEvents }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("fester-ai error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
