import { Menu, LogIn, PlusSquare, Grid3x3, Bookmark, Play, Share2, Heart, Download, Clapperboard, Repeat2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useMyEvents } from "@/hooks/useEvents";
import { useFavoriteEvents } from "@/hooks/useFavorites";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import VerifiedBadge from "@/components/VerifiedBadge";
import { toEmbed, videoThumb } from "@/lib/deezer";
import { useToast } from "@/hooks/use-toast";

const useFollowCounts = (id?: string) =>
  useQuery({
    queryKey: ["follow-counts", id],
    enabled: !!id,
    queryFn: async () => {
      const [a, b] = await Promise.all([
        supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", id!),
        supabase.from("follows").select("id", { count: "exact", head: true }).eq("follower_id", id!),
      ]);
      return { followers: a.count ?? 0, following: b.count ?? 0 };
    },
  });

const ProfilePage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, profile, loading } = useAuth();
  const [tab, setTab] = useState<"posts" | "saved" | "liked" | "downloads" | "videos" | "reposts">("posts");
  const { data: likedEvents = [] } = useFavoriteEvents("liked");
  const { data: myEvents = [] } = useMyEvents(user?.id);
  const { data: savedEvents = [] } = useFavoriteEvents("saved");
  const { data: counts } = useFollowCounts(user?.id);

  if (!loading && !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6">
        <LogIn className="h-12 w-12 text-primary" />
        <h2 className="font-display text-xl font-bold text-foreground">Sign in to view your profile</h2>
        <button onClick={() => navigate("/auth")} className="rounded-lg bg-primary px-8 py-3 text-sm font-bold text-primary-foreground">Sign In</button>
        <button onClick={() => navigate("/")} className="text-xs text-muted-foreground">Continue as Guest</button>
      </div>
    );
  }

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "User";
  const handle = profile?.username || user?.email?.split("@")[0] || "user";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const readIds = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pool: any[] = [...myEvents, ...savedEvents, ...likedEvents];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const byIds = (ids: string[]) => pool.filter((e: any, i) => ids.includes(e.id) && pool.findIndex((x: any) => x.id === e.id) === i);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const grid: any[] = tab === "posts" ? myEvents : tab === "saved" ? savedEvents : tab === "liked" ? likedEvents
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    : tab === "videos" ? myEvents.filter((e: any) => e.video_url || e.video_file)
    : byIds(readIds(tab === "downloads" ? "ff_downloads" : "ff_reposts"));

  const shareProfile = async () => {
    const url = `${location.origin}/profile`;
    if (navigator.share) { try { await navigator.share({ title: displayName, url }); return; } catch { /* cancelled */ } }
    await navigator.clipboard?.writeText(url);
    toast({ title: "Profile link copied" });
  };

  const Stat = ({ n, label }: { n: number; label: string }) => (
    <div className="text-center"><p className="text-base font-bold text-foreground">{n}</p><p className="text-[13px] text-foreground">{label}</p></div>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center justify-between px-4 py-3">
        <h1 className="flex items-center gap-1 text-lg font-bold text-foreground">{handle}<VerifiedBadge className="h-4 w-4" show={!!(profile as { is_verified?: boolean } | null)?.is_verified} /></h1>
        <div className="flex items-center gap-4">
          <button onClick={() => navigate("/post")} aria-label="Create"><PlusSquare className="h-6 w-6 text-foreground" /></button>
          <button onClick={() => navigate("/settings")} aria-label="Menu"><Menu className="h-6 w-6 text-foreground" /></button>
        </div>
      </header>

      <div className="flex items-center gap-6 px-4">
        <Avatar className="h-20 w-20 border border-border">
          {profile?.avatar_url ? <AvatarImage src={profile.avatar_url} alt={displayName} /> : <AvatarFallback className="bg-muted text-xl font-bold text-muted-foreground">{initials}</AvatarFallback>}
        </Avatar>
        <div className="flex flex-1 justify-around">
          <Stat n={myEvents.length} label="posts" />
          <Stat n={counts?.followers ?? 0} label="followers" />
          <Stat n={counts?.following ?? 0} label="following" />
        </div>
      </div>

      <div className="mt-3 px-4">
        <p className="text-sm font-semibold text-foreground">{displayName}</p>
        {profile?.bio && <p className="whitespace-pre-line text-sm text-foreground">{profile.bio}</p>}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 px-4">
        <button onClick={() => navigate("/edit-profile")} className="rounded-lg bg-muted py-1.5 text-sm font-semibold text-foreground">Edit profile</button>
        <button onClick={shareProfile} className="flex items-center justify-center gap-1 rounded-lg bg-muted py-1.5 text-sm font-semibold text-foreground"><Share2 className="h-4 w-4" />Share profile</button>
      </div>

      <div className="mt-4 flex gap-4 overflow-x-auto px-4 hide-scrollbar">
        {["New", ...myEvents.slice(0, 6).map((e: { title?: string }) => (e.title || "Moment").slice(0, 10))].map((t, i) => (
          <button key={i} onClick={() => i === 0 && navigate("/post")} className="flex w-16 flex-shrink-0 flex-col items-center gap-1">
            <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-border bg-muted p-0.5">
              {i === 0 ? <PlusSquare className="h-6 w-6 text-foreground" /> : (myEvents[i - 1] as { image_url?: string })?.image_url
                ? <img src={(myEvents[i - 1] as { image_url?: string }).image_url} alt="" className="h-full w-full rounded-full object-cover" />
                : <span className="h-full w-full rounded-full bg-secondary" />}
            </span>
            <span className="w-full truncate text-center text-[11px] text-foreground">{t}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-6 border-t border-border">
        {([["posts", Grid3x3], ["videos", Clapperboard], ["liked", Heart], ["saved", Bookmark], ["reposts", Repeat2], ["downloads", Download]] as const).map(([k, Icon]) => (
          <button key={k} onClick={() => setTab(k)} aria-label={k}
            className={`flex justify-center py-2.5 ${tab === k ? "border-b-2 border-foreground text-foreground" : "text-muted-foreground"}`}>
            <Icon className="h-5 w-5" />
          </button>
        ))}
      </div>

      {grid.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">{tab === "posts" ? "No posts yet" : `No ${tab} yet`}</p>
      ) : (
        <div className="grid grid-cols-3 gap-0.5">
          {grid.map((e) => {
            const img = e.image_url || videoThumb(e.video_url) || "/placeholder.svg";
            return (
              <button key={e.id} onClick={() => navigate(`/event/${e.id}`)} className="relative aspect-square overflow-hidden bg-muted">
                <img src={img} alt={e.title} loading="lazy" className="h-full w-full object-cover" />
                {toEmbed(e.video_url) && <Play className="absolute right-1.5 top-1.5 h-4 w-4 fill-background text-background" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
