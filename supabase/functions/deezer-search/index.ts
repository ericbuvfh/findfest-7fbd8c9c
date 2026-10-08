import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

// Proxies Deezer's public API (it has no CORS) for song search and fresh 30s previews.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  try {
    const body = await req.json().catch(() => ({}));
    const q = typeof body.q === "string" ? body.q.trim().slice(0, 100) : "";
    const id = typeof body.id === "number" || /^\d+$/.test(String(body.id ?? "")) ? String(body.id) : "";
    const map = (t: any) => ({
      id: t.id,
      title: t.title,
      artist: t.artist?.name ?? "",
      cover: t.album?.cover_medium ?? "",
      preview: t.preview ?? "",
    });
    if (id) {
      const r = await fetch(`https://api.deezer.com/track/${id}`);
      const t = await r.json();
      if (t.error) return json({ error: "Track not found" }, 404);
      return json({ track: map(t) });
    }
    const url = q
      ? `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=20`
      : `https://api.deezer.com/chart/0/tracks?limit=20`;
    const r = await fetch(url);
    const d = await r.json();
    return json({ tracks: (d.data ?? []).filter((t: any) => t.preview).map(map) });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Failed" }, 500);
  }
});
