import { useEffect, useRef, useState } from "react";
import { Music2, Pause, Play } from "lucide-react";
import { freshPreview } from "@/lib/deezer";

export interface PostSoundData { id: number; title: string; artist: string; cover?: string }

let current: HTMLAudioElement | null = null;

/** Small music pill on a post; only one post plays at a time. */
const PostSound = ({ sound }: { sound: PostSoundData }) => {
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = async () => {
    if (playing) { audio.current?.pause(); return; }
    try {
      if (!audio.current) {
        const src = await freshPreview(sound.id);
        if (!src) return;
        const a = new Audio(src);
        a.onplay = () => setPlaying(true);
        a.onpause = () => setPlaying(false);
        a.onended = () => setPlaying(false);
        audio.current = a;
      }
      if (current && current !== audio.current) current.pause();
      current = audio.current;
      await audio.current.play();
    } catch { setPlaying(false); }
  };

  return (
    <button onClick={toggle}
      className="absolute bottom-2 left-2 flex max-w-[70%] items-center gap-2 rounded-full bg-foreground/70 py-1 pl-1 pr-3 text-background backdrop-blur-sm">
      {sound.cover
        ? <img src={sound.cover} alt="" className={`h-6 w-6 rounded-full object-cover ${playing ? "animate-spin [animation-duration:4s]" : ""}`} />
        : <Music2 className="h-4 w-4" />}
      {playing ? <Pause className="h-3.5 w-3.5 shrink-0" /> : <Play className="h-3.5 w-3.5 shrink-0" />}
      <span className="truncate text-[11px] font-semibold">{sound.title} · {sound.artist}</span>
    </button>
  );
};

export default PostSound;
