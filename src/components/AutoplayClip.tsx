import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import type { PipedClip } from "@/lib/piped";

/** In-feed YouTube clip (found via Piped) that plays when on screen and stops when scrolled past. */
const AutoplayClip = ({ clip }: { clip: PipedClip }) => {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);

  const cmd = (func: string) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");

  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.intersectionRatio >= 0.6), { threshold: [0, 0.6, 1] });
    io.observe(el); return () => io.disconnect();
  }, []);

  useEffect(() => { if (visible && !paused) cmd("playVideo"); else cmd("pauseVideo"); }, [visible, paused]);
  useEffect(() => { cmd(muted ? "mute" : "unMute"); }, [muted]);

  const src = `https://www.youtube-nocookie.com/embed/${clip.id}?enablejsapi=1&autoplay=0&mute=1&playsinline=1&loop=1&playlist=${clip.id}&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&rel=0`;

  return (
    <div ref={box} className="my-3">
      <div className="px-4 pb-2">
        <p className="text-[13px] font-semibold text-foreground">{clip.author}</p>
        <p className="line-clamp-1 text-[12px] text-muted-foreground">{clip.title}</p>
      </div>
      <div className="relative aspect-[9/12] w-full overflow-hidden bg-card">
        {visible || frame.current ? (
          <iframe ref={frame} src={src} title={clip.title} allow="autoplay; encrypted-media" className="pointer-events-none absolute inset-0 h-full w-full"
            onLoad={() => { if (visible && !paused) cmd("playVideo"); cmd(muted ? "mute" : "unMute"); }} />
        ) : (
          <img src={clip.thumb} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <button aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)} className="absolute inset-0 flex items-center justify-center">
          {paused && <span className="flex h-14 w-14 items-center justify-center rounded-full bg-background/70"><Play className="h-7 w-7 text-foreground" /></span>}
        </button>
        <button aria-label="Pause" onClick={() => setPaused((p) => !p)} className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-background/70">
          {paused ? <Play className="h-4 w-4 text-foreground" /> : <Pause className="h-4 w-4 text-foreground" />}
        </button>
        <button aria-label={muted ? "Unmute" : "Mute"} onClick={() => setMuted((m) => !m)} className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-background/70">
          {muted ? <VolumeX className="h-4 w-4 text-foreground" /> : <Volume2 className="h-4 w-4 text-foreground" />}
        </button>
      </div>
    </div>
  );
};

export default AutoplayClip;
