import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { StoryGroup } from "@/hooks/useStories";

interface Props {
  groups: StoryGroup[];
  startGroup: number;
  onClose: () => void;
}

const DURATION = 5000;

const timeAgo = (iso: string) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h`;
};

const StoryViewer = ({ groups, startGroup, onClose }: Props) => {
  const [gi, setGi] = useState(startGroup);
  const [si, setSi] = useState(0);
  const [progress, setProgress] = useState(0);

  const group = groups[gi];
  const story = group?.stories[si];

  const next = () => {
    if (!group) return onClose();
    if (si + 1 < group.stories.length) {
      setSi(si + 1);
    } else if (gi + 1 < groups.length) {
      setGi(gi + 1);
      setSi(0);
    } else {
      onClose();
    }
  };

  const prev = () => {
    if (si > 0) setSi(si - 1);
    else if (gi > 0) {
      setGi(gi - 1);
      setSi(0);
    }
  };

  useEffect(() => {
    setProgress(0);
    const step = 50;
    const timer = setInterval(() => {
      setProgress((p) => {
        const nextP = p + (step / DURATION) * 100;
        if (nextP >= 100) {
          clearInterval(timer);
          next();
          return 100;
        }
        return nextP;
      });
    }, step);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gi, si]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!group || !story) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/95">
      <div className="relative h-full w-full max-w-[430px] overflow-hidden bg-foreground">
        {/* Progress bars */}
        <div className="absolute left-0 right-0 top-0 z-20 flex gap-1 p-2">
          {group.stories.map((_, i) => (
            <div key={i} className="h-0.5 flex-1 overflow-hidden rounded-full bg-background/30">
              <div
                className="h-full bg-background transition-[width] duration-75"
                style={{ width: i < si ? "100%" : i === si ? `${progress}%` : "0%" }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute left-0 right-0 top-4 z-20 flex items-center gap-2 px-3 pt-2">
          <Avatar className="h-8 w-8 border border-background/60">
            {group.authorAvatar && <AvatarImage src={group.authorAvatar} />}
            <AvatarFallback className="bg-primary/20 text-[11px] font-bold text-primary">
              {group.authorName[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs font-semibold text-background">{group.authorName}</span>
          <span className="text-[11px] text-background/70">{timeAgo(story.createdAt)}</span>
          <button onClick={onClose} aria-label="Close" className="ml-auto rounded-full p-1.5 text-background active:scale-90">
            <X className="h-5 w-5" />
          </button>
        </div>

        <img src={story.imageUrl} alt={story.caption || "Story"} className="h-full w-full object-contain" />

        {story.caption && (
          <p className="absolute bottom-16 left-0 right-0 px-5 text-center text-sm font-medium text-background drop-shadow">
            {story.caption}
          </p>
        )}

        {/* Tap zones */}
        <button aria-label="Previous" onClick={prev} className="absolute inset-y-0 left-0 z-10 w-1/3" />
        <button aria-label="Next" onClick={next} className="absolute inset-y-0 right-0 z-10 w-2/3" />
      </div>
    </div>
  );
};

export default StoryViewer;
