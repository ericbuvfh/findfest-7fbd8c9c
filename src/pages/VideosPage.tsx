import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Heart, MessageCircle, Share2, Volume2, VolumeX, Play, Music2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEvents } from "@/hooks/useEvents";
import { toEmbed } from "@/lib/deezer";
import { loadFeed, getCachedFeed, recordSignal, type PipedClip } from "@/lib/piped";
import CommentsSheet from "@/components/CommentsSheet";

interface Clip {
  id: string; kind: "yt" | "video" | "iframe"; src: string; title: string; author: string;
  thumb?: string; topic?: string; eventId?: string; views?: number;
}

const fmt = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K` : String(n);
const seed = (id: string) => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

let soundUnlocked = false;

const Slide = ({ clip, muted, onMute }: { clip: Clip; muted: boolean; onMute: () => void }) => {
  const box = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [liked, setLiked] = useState(false);
  const [more, setMore] = useState(false);
  const [comments, setComments] = useState(false);
  const [reacts, setReacts] = useState<Record<string, number>>(() => { try { return JSON.parse(localStorage.getItem(`ff_react_${clip.id}`) || "{}"); } catch { return {}; } });
  const [bursts, setBursts] = useState<{ id: number; e: string; x: number }[]>([]);
  const react = (e: string) => {
    const next = { ...reacts, [e]: (reacts[e] || 0) + 1 };
    setReacts(next); localStorage.setItem(`ff_react_${clip.id}`, JSON.stringify(next));
    const id = Date.now() + Math.random();
    setBursts((b) => [...b, { id, e, x: Math.random() * 60 - 30 }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1200);
  };
  const h = seed(clip.id);
  const likes = (clip.views ? Math.floor(clip.views / 18) : 0) || 1200 + (h % 900000);
  const commentsN = Math.floor(likes * 0.03) + (h % 300);
  const shares = Math.floor(likes * 0.02) + (h % 120);

  const cmd = (func: string) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");

  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.intersectionRatio > 0.6), { threshold: [0, 0.6, 1] });
    io.observe(el); return () => io.disconnect();
  }, []);

  useEffect(() => { if (!active) setPaused(false); }, [active]);

  useEffect(() => {
    const play = active && !paused;
    if (clip.kind === "yt") { if (play) { cmd("playVideo"); cmd(muted ? "mute" : "unMute"); } else cmd("pauseVideo"); }
    const v = video.current; if (v) { v.muted = muted; if (play) v.play().catch(() => {}); else v.pause(); }
  }, [active, paused, muted, clip.kind]);

  useEffect(() => {
    if (!active || !clip.topic) return;
    const start = Date.now();
    return () => recordSignal({ id: clip.id, topic: clip.topic, author: clip.author }, Date.now() - start > 8000 ? 1 : -0.5);
  }, [active, clip]);

  const share = async () => {
    const url = clip.kind === "yt" ? `https://youtu.be/${clip.id}` : clip.eventId ? `${location.origin}/event/${clip.eventId}` : location.href;
    if (navigator.share) { try { await navigator.share({ title: clip.title, url }); return; } catch { /* cancelled */ } }
    navigator.clipboard?.writeText(url);
  };

  const ytSrc = `https://www.youtube-nocookie.com/embed/${clip.id}?enablejsapi=1&autoplay=1&mute=1&playsinline=1&loop=1&playlist=${clip.id}&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&rel=0`;

  return (
    <section ref={box} className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden bg-black">
      {clip.thumb && <img src={clip.thumb} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl" />}
      <div className="absolute left-1/2 top-1/2 z-0 aspect-video w-full max-w-5xl -translate-x-1/2 -translate-y-1/2 overflow-hidden bg-black">
        {clip.kind === "yt" ? (
          active ? (
            <iframe ref={frame} src={ytSrc} title={clip.title} allow="autoplay; encrypted-media"
              onLoad={() => { cmd("playVideo"); if (!muted) cmd("unMute"); }}
              className="pointer-events-none h-full w-full border-0" />
          ) : clip.thumb ? <img src={clip.thumb} alt="" className="h-full w-full object-contain" /> : null
        ) : clip.kind === "video" ? (
          <video ref={video} src={clip.src} loop playsInline muted={muted} preload="metadata" className="h-full w-full object-contain" />
        ) : active ? (
          <iframe src={clip.src} title={clip.title} allow="autoplay; encrypted-media" className="h-full w-full border-0" />
        ) : null}
      </div>

      <button aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)} onDoubleClick={() => setLiked(true)} className="absolute inset-0" />
      {paused && <Play className="pointer-events-none absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 fill-white/80 text-white/80" />}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/85 to-transparent" />

      <div className="absolute bottom-8 right-2 flex flex-col items-center gap-5 text-white">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-extrabold ring-2 ring-white">{clip.author[0]?.toUpperCase()}</div>
        <button onClick={() => { setLiked((l) => !l); if (!liked) recordSignal({ id: clip.id, topic: clip.topic, author: clip.author }, 3); }} aria-label="Like" className="flex flex-col items-center gap-1 text-[12px] font-bold">
          <Heart className={`h-8 w-8 drop-shadow ${liked ? "fill-primary text-primary" : ""}`} />{fmt(likes + (liked ? 1 : 0))}
        </button>
        <button onClick={() => setComments(true)} aria-label="Comments" className="flex flex-col items-center gap-1 text-[12px] font-bold">
          <MessageCircle className="h-8 w-8 drop-shadow" />{fmt(commentsN)}
        </button>
        <button onClick={share} aria-label="Share" className="flex flex-col items-center gap-1 text-[12px] font-bold">
          <Share2 className="h-8 w-8 drop-shadow" />{fmt(shares)}
        </button>
        <button onClick={onMute} aria-label={muted ? "Unmute" : "Mute"} className="rounded-full bg-white/20 p-2 backdrop-blur">
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
        <div className="flex h-11 w-11 animate-spin items-center justify-center rounded-full bg-gradient-to-br from-zinc-700 to-black ring-4 ring-zinc-800 [animation-duration:4s]">
          <Music2 className="h-4 w-4" />
        </div>
      </div>

      <div className="absolute bottom-32 left-3 z-10 flex gap-1.5">
        {["❤️", "🔥", "😂", "🤯", "👏"].map((e) => (
          <button key={e} onClick={() => react(e)} aria-label={`React ${e}`} className="flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[15px] text-white backdrop-blur active:scale-90">
            {e}{reacts[e] ? <span className="text-[11px] font-bold">{reacts[e]}</span> : null}
          </button>
        ))}
      </div>
      {bursts.map((b) => (
        <span key={b.id} className="pointer-events-none absolute bottom-40 left-24 z-20 text-4xl animate-[ffFly_1.2s_ease-out_forwards]" style={{ marginLeft: b.x }}>{b.e}</span>
      ))}

      <div className="absolute bottom-6 left-3 right-20 text-white">
        <p className="text-[15px] font-bold">@{clip.author.toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 24) || "creator"}</p>
        <button onClick={() => setMore((m) => !m)} className={`mt-1 text-left text-[14px] leading-snug ${more ? "" : "line-clamp-2"}`}>{clip.title}</button>
        <p className="mt-2 flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-[13px]"><Music2 className="h-3.5 w-3.5 shrink-0" />Original sound · {clip.author}</p>
      </div>

      {clip.eventId && <CommentsSheet targetId={clip.eventId} open={comments} onClose={() => setComments(false)} />}
      {!clip.eventId && comments && (
        <div className="absolute inset-x-0 bottom-0 z-20 rounded-t-2xl bg-card p-5 pb-10 text-card-foreground" onClick={() => setComments(false)}>
          <p className="text-center text-sm font-bold">{fmt(commentsN)} comments</p>
          <p className="mt-3 text-center text-sm text-muted-foreground">Comments for this video live on YouTube. Tap to close.</p>
        </div>
      )}
    </section>
  );
};

const VideosPage = () => {
  const [muted, setMuted] = useState(!soundUnlocked);
  const [tab, setTab] = useState<"foryou" | "following">("foryou");
  const { data: events } = useEvents();
  const { data: uploads } = useQuery({
    queryKey: ["videos-tab-uploads"],
    queryFn: async () => {
      const { data } = await supabase.from("videos").select("id, video_url, title, video_type").neq("video_type", "story").order("created_at", { ascending: false }).limit(50);
      return data ?? [];
    },
  });
  const { data: yt = [] } = useQuery<PipedClip[]>({ queryKey: ["home-clips"], queryFn: loadFeed, placeholderData: getCachedFeed, staleTime: 10 * 60_000 });

  const clips = useMemo<Clip[]>(() => {
    const community: Clip[] = [
      ...(events || []).flatMap((e) => { const em = toEmbed(e.video_url); return em ? [{ id: `ev-${e.id}`, kind: em.kind, src: em.src, title: e.description || e.title, author: e.organizer_name || "findfest", eventId: e.id } as Clip] : []; }),
      ...(uploads || []).flatMap((v) => v.video_url ? [{ id: `vid-${v.id}`, kind: "video", src: v.video_url, title: v.title || "FindFest clip", author: "findfest" } as Clip] : []),
    ];
    const fromYt: Clip[] = yt.map((c) => ({ id: c.id, kind: "yt", src: "", title: c.title, author: c.author, thumb: c.thumb, topic: c.topic, views: c.views }));
    if (tab === "following") return community;
    const out: Clip[] = []; let ci = 0;
    fromYt.forEach((c, i) => { out.push(c); if (i % 3 === 2 && ci < community.length) out.push(community[ci++]); });
    return [...out, ...community.slice(ci)];
  }, [events, uploads, yt, tab]);

  const navigate = useNavigate();
  const toggleMute = () => setMuted((m) => { soundUnlocked = m; return !m; });

  return (
    <main className="relative h-[100dvh] snap-y snap-mandatory overflow-y-scroll bg-black hide-scrollbar">
      <header className="sticky top-0 z-30 flex h-0 items-start justify-center gap-5 overflow-visible pt-3 text-white">
        <button onClick={() => navigate("/")} aria-label="Back to home" className="absolute left-3 top-2 rounded-full bg-black/30 p-2 backdrop-blur"><ArrowLeft className="h-5 w-5" /></button>
        {(["following", "foryou"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`pb-1 text-[16px] font-bold drop-shadow ${tab === t ? "border-b-2 border-white" : "text-white/60"}`}>
            {t === "foryou" ? "For You" : "Following"}
          </button>
        ))}
      </header>
      {clips.length === 0 ? (
        <p className="pt-40 text-center text-sm text-white/70">Loading videos…</p>
      ) : clips.map((c) => <Slide key={c.id} clip={c} muted={muted} onMute={toggleMute} />)}
    </main>
  );
};

export default VideosPage;
