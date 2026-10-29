import { useEffect, useRef, useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useStories, useUploadStory, usePruneExpiredStories } from "@/hooks/useStories";
import StoryViewer from "@/components/StoryViewer";
import { useToast } from "@/hooks/use-toast";

const StoriesBar = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: groups = [] } = useStories();
  const upload = useUploadStory();
  const prune = usePruneExpiredStories();
  const inputRef = useRef<HTMLInputElement>(null);
  const [viewer, setViewer] = useState<number | null>(null);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (user?.id) prune.mutate(user.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "Photo too large", description: "Please pick an image under 10MB.", variant: "destructive" });
      return;
    }
    try {
      setPct(0);
      await upload.mutateAsync({ file, onProgress: setPct });
      toast({ title: "Story added", description: "It disappears in 24 hours." });
    } catch (err: any) {
      toast({ title: "Couldn't add story", description: err.message, variant: "destructive" });
    }
  };

  const addStory = () => {
    if (!user) {
      navigate("/auth");
      return;
    }
    inputRef.current?.click();
  };

  const myAvatar = profile?.avatar_url;

  return (
    <section className="mb-3 border-b border-border px-4 pb-3 pt-2">
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onPick} />
      <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-1">
        {/* Add your story */}
        <button onClick={addStory} className="group flex flex-col items-center gap-1.5">
          <div className="relative h-[60px] w-[60px] overflow-hidden rounded-full border-2 border-dashed border-primary/40 bg-accent transition-colors group-hover:border-primary">
            {myAvatar ? (
              <img src={myAvatar} alt="You" className="h-full w-full object-cover opacity-80" />
            ) : null}
            <span className="absolute inset-0 flex items-center justify-center">
              {upload.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              ) : (
                <Plus className="h-6 w-6 text-primary" />
              )}
            </span>
          </div>
          <span className="w-16 text-center text-[10px] font-medium text-muted-foreground">
            {upload.isPending ? `${pct}%` : "Your story"}
          </span>
        </button>

        {groups.map((g, i) => (
          <button key={g.userId} onClick={() => setViewer(i)} className="flex flex-col items-center gap-1.5 group">
            <div className="story-ring rounded-full p-[2.5px] transition-transform group-active:scale-95">
              <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-card">
                <img
                  src={g.stories[0].imageUrl}
                  alt={g.authorName}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
            </div>
            <span className="w-16 truncate text-center text-[10px] font-medium text-muted-foreground">
              {g.authorName}
            </span>
          </button>
        ))}

        {Array.from({ length: Math.max(0, 5 - groups.length) }).map((_, i) => (
          <button key={`ph-${i}`} onClick={addStory} className="flex flex-col items-center gap-1.5" aria-label="Add a story">
            <div className="story-ring rounded-full p-[2.5px] opacity-70">
              <div
                className="h-14 w-14 rounded-full border-2 border-card"
                style={{ background: ["hsl(199 95% 50%)", "hsl(268 85% 60%)", "hsl(330 85% 58%)", "hsl(28 95% 55%)", "hsl(160 70% 42%)"][i % 5] }}
              />
            </div>
            <span className="w-16 truncate text-center text-[10px] font-medium text-muted-foreground">Story</span>
          </button>
        ))}
      </div>

      {viewer !== null && groups.length > 0 && (
        <StoryViewer groups={groups} startGroup={viewer} onClose={() => setViewer(null)} />
      )}
    </section>
  );
};

export default StoriesBar;
