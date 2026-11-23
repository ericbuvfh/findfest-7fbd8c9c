import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod";

const BodySchema = z.object({
  caption: z.string().trim().min(1).max(250),
  title: z.string().trim().max(80),
});

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!supabaseUrl || !anonKey || !apiKey) return json({ error: "AI caption editing is not configured." }, 500);

    const client = createClient(supabaseUrl, anonKey);
    const { data: authData, error: authError } = await client.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "Sign in to edit captions with AI." }, 401);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Enter a caption of up to 250 characters." }, 400);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        stream: true,
        reasoning: { effort: "low", summary: "auto" },
        include: ["reasoning.encrypted_content"],
        input: [
          {
            role: "developer",
            content: "Rewrite the event caption so it is clear, lively, and social. Preserve every factual detail. Return only the improved caption, no quotes or labels. Keep it within 250 characters and use at most one emoji.",
          },
          {
            role: "user",
            content: `Event title: ${parsed.data.title || "Untitled event"}\nCaption: ${parsed.data.caption}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      const message = await response.text().catch(() => "AI caption editing failed.");
      return json({ error: message || "AI caption editing failed." }, response.status);
    }
    if (!response.body) return json({ error: "AI returned no response." }, 502);

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let caption = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const raw = line.slice(6).trim();
        if (!raw || raw === "[DONE]") continue;
        try {
          const event = JSON.parse(raw);
          if (event.type === "response.output_text.delta" && typeof event.delta === "string") caption += event.delta;
        } catch {
          // Ignore non-JSON SSE control lines.
        }
      }
    }

    const cleaned = caption.trim().replace(/^['\"]|['\"]$/g, "").slice(0, 250);
    if (!cleaned) return json({ error: "AI returned an empty caption." }, 502);
    return json({ caption: cleaned });
  } catch (error) {
    console.error("edit-event-caption error", error);
    return json({ error: error instanceof Error ? error.message : "AI caption editing failed." }, 500);
  }
});
