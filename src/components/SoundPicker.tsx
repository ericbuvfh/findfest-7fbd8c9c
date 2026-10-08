import { useEffect, useRef, useState } from "react";
import { Loader2, Music2, Pause, Play, Search, X } from "lucide-react";
import { searchDeezer, type DeezerTrack } from "@/lib/deezer";

interface Props {
  open: boolean;
  onClose: () => void;
  onPick: (t: DeezerTrack) => void;
}

const SoundPicker = ({ open, onClose, onPick }: Props) => {
  const [q, setQ] = useState("");
  const [tracks, setTracks] = useState<DeezerTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!open) { audio.current?.pause(); setPlaying(null); return; }
    const h = setTimeout(async () => {
      setLoading(true);
      try { setTracks(await searchDeezer(q)); } catch { setTracks([]); }
      setLoading(false);
    }, 350);
    return () => clearTimeout(h);
  }, [q, open]);

  const toggle = (t: DeezerTrack) => {
    if (playing === t.id) { audio.current?.pause(); setPlaying(null); return; }
    audio.current?.pause();
    audio.current = new Audio(t.preview);
    audio.current.play().catch(() => {});
    audio.current.onended = () => setPlaying(null);
    setPlaying(t.id);
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/40 sm:items-center" onClick={onClose}>
      <div className="flex max-h-[80vh] w-full max-w-md flex-col rounded-t-2xl bg-card sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-border p-3">
          <Music2 className="h-5 w-5 text-primary" />
          <h2 className="flex-1 text-sm font-bold text-foreground">Add sound</h2>
          <button onClick={onClose} aria-label="Close"><X className="h-5 w-5 text-muted-foreground" /></button>
        </div>
        <div className="p-3">
          <div className="flex items-center gap-2 rounded-full bg-muted px-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search songs or artists"
              className="h-10 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
          </div>
          <p className="mt-1 px-1 text-[10px] text-muted-foreground">{q ? "Results" : "Top charts"} · 30s previews from Deezer</p>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-3">
          {loading && <Loader2 className="mx-auto my-6 h-5 w-5 animate-spin text-muted-foreground" />}
          {!loading && tracks.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">No songs found</p>}
          {!loading && tracks.map((t) => (
            <div key={t.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted">
              <button onClick={() => toggle(t)} className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md" aria-label="Preview">
                <img src={t.cover} alt="" className="h-full w-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-foreground/30 text-background">
                  {playing === t.id ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </span>
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{t.title}</p>
                <p className="truncate text-xs text-muted-foreground">{t.artist}</p>
              </div>
              <button onClick={() => { audio.current?.pause(); onPick(t); onClose(); }}
                className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">Use</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default SoundPicker;
