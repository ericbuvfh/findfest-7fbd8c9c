import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { PipedClip } from "@/lib/piped";

/** In-feed 16:9 clip: plays with sound when on screen, stops when scrolled past. Only a pause button. */
const AutoplayClip = ({ clip }: { clip: PipedClip }) => {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);

  const cmd = (func: string) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");

  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.intersectionRatio >= 0.6), { threshold: [0, 0.6, 1] });
    io.observe(el); return () => io.disconnect();
  }, []);

  // Browsers only allow sound after the first tap/scroll; unmute as soon as that happens.
  useEffect(() => {
    const unlock = () => cmd("unMute");
    const evs = ["pointerdown", "touchstart", "keydown", "scroll"];
    evs.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    return () => evs.forEach((e) => window.removeEventListener(e, unlock));
  }, []);

  useEffect(() => { if (visible && !paused) { cmd("playVideo"); cmd("unMute"); } else cmd("pauseVideo"); }, [visible, paused]);

  const src = `https://www.youtube-nocookie.com/embed/${clip.id}?enablejsapi=1&autoplay=0&playsinline=1&loop=1&playlist=${clip.id}&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&rel=0&showinfo=0&cc_load_policy=0`;

  return (
    <div ref={box} className="my-3">
      <div className="relative aspect-video w-full overflow-hidden bg-foreground">
        {visible || frame.current ? (
          <iframe ref={frame} src={src} title={clip.title} allow="autoplay; encrypted-media"
            className="pointer-events-none absolute inset-0 h-[calc(100%+120px)] w-full -translate-y-[60px]"
            onLoad={() => { if (visible && !paused) { cmd("playVideo"); cmd("unMute"); } }} />
        ) : (
          <img src={clip.thumb} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        )}
        <button aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)} className="absolute inset-0" />
        <button aria-label={paused ? "Play" : "Pause"} onClick={() => setPaused((p) => !p)}
          className="absolute bottom-3 left-3 flex h-9 w-9 items-center justify-center rounded-full bg-background/80">
          {paused ? <Play className="h-4 w-4 text-foreground" /> : <Pause className="h-4 w-4 text-foreground" />}
        </button>
      </div>
    </div>
  );
};

export default AutoplayClip;
