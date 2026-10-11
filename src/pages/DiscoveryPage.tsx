import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Heart, MessageCircle, Share2, Volume2, VolumeX, Clapperboard, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useEvents } from "@/hooks/useEvents";
import { toEmbed } from "@/lib/deezer";
import { loadFeed, ytEmbed, recordSignal } from "@/lib/piped";

interface Clip {
  id: string;
  src: string;
  kind: "video" | "iframe";
  title: string;
  author: string;
  eventId?: string;
  topic?: string;
  ytId?: string;
}

/** Free festival/party clips (Mixkit, free licence) so the feed is never empty. */
const STOCK: Clip[] = [4116, 4123, 4640, 4642, 1191, 32761, 47040, 4094].map((n, i) => ({
  id: `stock-${n}`,
  src: `https://assets.mixkit.co/videos/${n}/${n}-720.mp4`,
  kind: "video",
  title: ["Festival night", "Crowd goes wild", "Party lights", "On the dancefloor", "Live on stage", "Weekend vibes", "Summer sessions", "Concert energy"][i],
  author: "FestVid",
}));

const VideoSlide = ({ clip, muted, onToggleMute }: { clip: Clip; muted: boolean; onToggleMute: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [liked, setLiked] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.intersectionRatio > 0.6), { threshold: [0, 0.6, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active && !paused) v.play().catch(() => {});
    else v.pause();
    if (!active) setPaused(false);
  }, [active, paused]);

  useEffect(() => {
    if (!active || !clip.topic) return;
    const start = Date.now();
    return () => recordSignal({ id: clip.ytId || clip.id, topic: clip.topic, author: clip.author }, Date.now() - start > 8000 ? 1 : -0.5);
  }, [active, clip]);

  const share = async () => {
    const url = clip.eventId ? `${location.origin}/event/${clip.eventId}` : location.href;
    if (navigator.share) { try { await navigator.share({ title: clip.title, url }); return; } catch { /* cancelled */ } }
    navigator.clipboard?.writeText(url);
  };

  return (
    <section ref={ref} className="relative h-[100dvh] w-full snap-start snap-always overflow-hidden bg-foreground">
      {clip.kind === "video" ? (
        <video ref={video} src={clip.src} muted={muted} loop playsInline preload="metadata"
          onClick={() => setPaused((p) => !p)} className="h-full w-full object-cover" />
      ) : active ? (
        <iframe src={clip.src} title={clip.title} allow="autoplay; encrypted-media" allowFullScreen className="h-full w-full border-0" />
      ) : <div className="h-full w-full" />}

      {paused && <Play className="pointer-events-none absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 fill-background/80 text-background/80" />}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-foreground/80 to-transparent" />

      <div className="absolute bottom-24 left-4 right-20 text-background">
        <p className="text-sm font-bold">@{clip.author}</p>
        <p className="mt-1 line-clamp-2 text-[15px] leading-snug">{clip.title}</p>
        {clip.eventId && (
          <button onClick={() => navigate(`/event/${clip.eventId}`)} className="mt-2 rounded-md bg-background/20 px-3 py-1.5 text-xs font-semibold backdrop-blur">
            View event
          </button>
        )}
      </div>

      <div className="absolute bottom-28 right-3 flex flex-col items-center gap-5 text-background">
        <button onClick={() => { setLiked((l) => !l); if (!liked) recordSignal({ id: clip.ytId || clip.id, topic: clip.topic, author: clip.author }, 3); }} aria-label="Like" className="flex flex-col items-center gap-1 text-xs font-semibold">
          <Heart className={`h-8 w-8 ${liked ? "fill-destructive text-destructive" : ""}`} />Like
        </button>
        <button onClick={() => clip.eventId && navigate(`/event/${clip.eventId}`)} aria-label="Comment" className="flex flex-col items-center gap-1 text-xs font-semibold">
          <MessageCircle className="h-8 w-8" />Comment
        </button>
        <button onClick={share} aria-label="Share" className="flex flex-col items-center gap-1 text-xs font-semibold">
          <Share2 className="h-8 w-8" />Share
        </button>
        {clip.kind === "video" && (
          <button onClick={onToggleMute} aria-label={muted ? "Unmute" : "Mute"} className="rounded-full bg-background/20 p-2 backdrop-blur">
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        )}
      </div>
    </section>
  );
};

const DiscoveryPage = () => {
  const [muted, setMuted] = useState(true);
  const { data: events } = useEvents();
  const { data: uploads } = useQuery({
    queryKey: ["festvid-videos"],
    queryFn: async () => {
      const { data } = await supabase.from("videos").select("id, video_url, title, video_type")
        .neq("video_type", "story").order("created_at", { ascending: false }).limit(50);
      return data ?? [];
    },
  });

  const { data: yt } = useQuery({ queryKey: ["festvid-yt"], queryFn: loadFeed, staleTime: 10 * 60 * 1000 });

  const clips = useMemo<Clip[]>(() => {
    const fromEvents = (events || []).flatMap((e) => {
      const em = toEmbed(e.video_url);
      return em ? [{ id: `ev-${e.id}`, src: em.src, kind: em.kind, title: e.title, author: "organizer", eventId: e.id }] : [];
    });
    const fromUploads = (uploads || []).flatMap((v) => {
      const em = toEmbed(v.video_url) ?? (v.video_url ? { kind: "video" as const, src: v.video_url } : null);
      return em ? [{ id: `vid-${v.id}`, src: em.src, kind: em.kind, title: v.title || "Event clip", author: "findfest" }] : [];
    });
    const fromYt: Clip[] = (yt || []).map((c) => ({ id: `yt-${c.id}`, src: ytEmbed(c.id), kind: "iframe", title: c.title, author: c.author, topic: c.topic, ytId: c.id }));
    // Interleave: every 3 algorithm clips, one community clip
    const community = [...fromEvents, ...fromUploads, ...STOCK];
    const out: Clip[] = [];
    let ci = 0;
    fromYt.forEach((c, i) => { out.push(c); if (i % 3 === 2 && ci < community.length) out.push(community[ci++]); });
    return [...out, ...community.slice(ci)];
  }, [events, uploads, yt]);

  return (
    <main className="relative h-[100dvh] snap-y snap-mandatory overflow-y-scroll bg-foreground hide-scrollbar">
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-center gap-2 py-3 text-background">
        <Clapperboard className="h-5 w-5" /><h1 className="text-base font-bold">FestVid</h1>
      </header>
      {clips.map((c) => <VideoSlide key={c.id} clip={c} muted={muted} onToggleMute={() => setMuted((m) => !m)} />)}
    </main>
  );
};

export default DiscoveryPage;
