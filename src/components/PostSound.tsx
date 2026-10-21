import { useEffect, useRef, useState, type RefObject } from "react";
import { Music2, Volume2, VolumeX } from "lucide-react";
import { freshPreview } from "@/lib/deezer";

export interface PostSoundData { id: number; title: string; artist: string; cover?: string }

let current: HTMLAudioElement | null = null;

/**
 * Song line shown under the author's name. Plays automatically while the
 * post is fully in view and stops as soon as it scrolls away.
 */
const PostSound = ({ sound, watchRef }: { sound: PostSoundData; watchRef: RefObject<HTMLElement> }) => {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  const ensure = async () => {
    if (audio.current) return audio.current;
    const src = await freshPreview(sound.id);
    if (!src) return null;
    const a = new Audio(src);
    a.loop = true;
    a.onplay = () => setPlaying(true);
    a.onpause = () => setPlaying(false);
    audio.current = a;
    return a;
  };

  useEffect(() => {
    const el = watchRef.current;
    if (!el) return;
    const io = new IntersectionObserver(async ([entry]) => {
      if (entry.intersectionRatio >= 0.7) {
        try {
          const a = await ensure();
          if (!a) return;
          if (current && current !== a) current.pause();
          current = a;
          a.muted = muted;
          await a.play();
        } catch { /* autoplay blocked until the user taps */ }
      } else {
        audio.current?.pause();
      }
    }, { threshold: [0, 0.7, 1] });
    io.observe(el);
    return () => { io.disconnect(); audio.current?.pause(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound.id]);

  const toggle = async () => {
    const a = await ensure();
    if (!a) return;
    if (!playing) {
      if (current && current !== a) current.pause();
      current = a; a.muted = false; setMuted(false);
      try { await a.play(); } catch { /* ignore */ }
      return;
    }
    a.muted = !a.muted; setMuted(a.muted);
  };

  return (
    <button onClick={toggle} className="flex max-w-full items-center gap-1 text-[12px] text-muted-foreground">
      <Music2 className={`h-3 w-3 shrink-0 ${playing && !muted ? "animate-pulse text-primary" : ""}`} />
      <span className="truncate">{sound.title} · {sound.artist}</span>
      {playing && (muted ? <VolumeX className="h-3 w-3 shrink-0" /> : <Volume2 className="h-3 w-3 shrink-0 text-primary" />)}
    </button>
  );
};

export default PostSound;
