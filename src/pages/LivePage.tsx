import { ArrowLeft, Heart, MessageCircle, Share2, Bookmark, Plus, VolumeX, Repeat2, UserPlus, UserCheck, Send } from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";
import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import { useMyLikes, useToggleLike } from "@/hooks/useLikes";
import { useFollowing, useToggleFollow, useComments, useAddComment, useMyReposts, useToggleRepost } from "@/hooks/useSocial";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { useHighlights, type HighlightItem } from "@/hooks/useHighlights";
import SmartVideo from "@/components/SmartVideo";
import InstagramEmbed from "@/components/InstagramEmbed";
import YouTubeEmbed, { isYouTubeUrl } from "@/components/YouTubeEmbed";

/** Live-updating like count for a target event. */
function LiveLikeCount({ eventId }: { eventId: string }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    const fetchCount = async () => {
      const { count: c } = await supabase
        .from("likes")
        .select("id", { count: "exact", head: true })
        .eq("event_id", eventId);
      if (active) setCount(c ?? 0);
    };
    fetchCount();
    const ch = supabase
      .channel(`like-count-${eventId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "likes", filter: `event_id=eq.${eventId}` }, fetchCount)
      .subscribe();
    return () => { active = false; supabase.removeChannel(ch); };
  }, [eventId]);
  if (count === null) return null;
  return <span className="text-[10px] font-bold text-white drop-shadow">{count}</span>;
}

interface VideoProfile {
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  is_verified?: boolean | null;
}

const LivePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: favorites = [] } = useFavorites();
  const toggleFav = useToggleFavorite();
  const { data: myLikes } = useMyLikes();
  const toggleLike = useToggleLike();
  const { data: following } = useFollowing();
  const toggleFollow = useToggleFollow();
  const { data: myReposts } = useMyReposts();
  const toggleRepost = useToggleRepost();
  const addComment = useAddComment();
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mutedVideos, setMutedVideos] = useState<Set<string>>(new Set());
  const [pausedVideos, setPausedVideos] = useState<Set<string>>(new Set());
  const [commentingVideo, setCommentingVideo] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const tapCountRef = useRef<Record<string, { count: number; timer: ReturnType<typeof setTimeout> | null }>>({});

  // Unified highlights feed (videos + event videos + slideshow-derived).
  const { data: pages, fetchNextPage, hasNextPage, isFetchingNextPage } = useHighlights();
  const videos = useMemo<HighlightItem[]>(
    () => (pages?.pages || []).flatMap((p) => p.items),
    [pages]
  );

  const userIds = [...new Set(videos.map((v) => v.user_id))];
  const { data: profiles = {} } = useQuery({
    queryKey: ["video-profiles", userIds],
    queryFn: async () => {
      if (userIds.length === 0) return {};
      const { data } = await supabase.from("profiles").select("id, full_name, username, avatar_url, is_verified").in("id", userIds);
      const map: Record<string, VideoProfile> = {};
      (data || []).forEach((p: any) => { map[p.id] = p; });
      return map;
    },
    enabled: userIds.length > 0,
  });

  // Detect current video via IntersectionObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-index"));
            if (!isNaN(idx)) setCurrentIndex(idx);
            // Infinite-scroll: when we reach the last few items, fetch more.
            if (!isNaN(idx) && idx >= videos.length - 2 && hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }
        });
      },
      { root: container, threshold: 0.6 }
    );
    const items = container.querySelectorAll("[data-index]");
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [videos, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Independent playback: only the active, non-paused video plays. All others
  // are paused AND rewound so coming back doesn't resume mid-clip.
  useEffect(() => {
    videos.forEach((v, i) => {
      const el = videoRefs.current[v.id];
      if (!el) return;
      const shouldPlay = i === currentIndex && !pausedVideos.has(v.id);
      if (shouldPlay) {
        el.play().catch(() => {});
      } else {
        el.pause();
        if (i !== currentIndex) {
          try { el.currentTime = 0; } catch {}
        }
      }
    });
  }, [currentIndex, videos, pausedVideos]);

  // Handle tap gestures: 1 tap = pause/play, 2 taps = like, 3 taps = mute/unmute
  const handleTap = useCallback((videoId: string) => {
    if (!tapCountRef.current[videoId]) {
      tapCountRef.current[videoId] = { count: 0, timer: null };
    }
    const ref = tapCountRef.current[videoId];
    ref.count++;
    if (ref.timer) clearTimeout(ref.timer);
    ref.timer = setTimeout(() => {
      const taps = ref.count;
      ref.count = 0;
      if (taps === 1) {
        // Toggle pause
        setPausedVideos((prev) => {
          const next = new Set(prev);
          if (next.has(videoId)) next.delete(videoId); else next.add(videoId);
          return next;
        });
      } else if (taps === 2) {
        // Like
        if (!user) { navigate("/auth"); return; }
        toggleFav.mutate({ eventId: videoId, type: "liked" });
        toast({ title: "❤️ Liked!" });
      } else if (taps >= 3) {
        // Toggle mute
        setMutedVideos((prev) => {
          const next = new Set(prev);
          if (next.has(videoId)) next.delete(videoId); else next.add(videoId);
          return next;
        });
        toast({ title: mutedVideos.has(videoId) ? "🔊 Unmuted" : "🔇 Muted" });
      }
    }, 300);
  }, [user, navigate, toggleFav, toast, mutedVideos]);

  const handleLike = (targetId: string) => {
    if (!user) { navigate("/auth"); return; }
    toggleLike.mutate(targetId);
  };

  const handleSave = (eventId: string) => {
    if (!user) { navigate("/auth"); return; }
    toggleFav.mutate({ eventId, type: "saved" });
  };

  const handleRepost = (item: HighlightItem) => {
    if (!user) { navigate("/auth"); return; }
    toggleRepost.mutate({ targetId: item.target_id, targetKind: item.target_kind });
    toast({ title: myReposts?.has(item.target_id) ? "Repost removed" : "Reposted!" });
  };

  const handleFollow = (targetUserId: string) => {
    if (!user) { navigate("/auth"); return; }
    if (targetUserId === user.id) return;
    toggleFollow.mutate(targetUserId);
  };

  const handleShare = async (video: HighlightItem) => {
    const url = video.video_url;
    if (navigator.share) {
      try { await navigator.share({ title: video.title, url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied!" });
    }
  };

  const handleSendComment = async (item: HighlightItem) => {
    if (!user) { navigate("/auth"); return; }
    if (!commentText.trim()) return;
    try {
      await addComment.mutateAsync({ targetId: item.target_id, targetKind: item.target_kind, content: commentText.trim() });
      setCommentText("");
      toast({ title: "Comment posted!" });
    } catch {
      toast({ title: "Could not post comment", variant: "destructive" });
    }
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5 text-white" />
        </button>
        <h1 className="font-display text-lg font-bold text-white animate-pulse">
          <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 bg-clip-text text-transparent">Event Highlights</span>
        </h1>
        <button onClick={() => navigate("/post")} className="rounded-full bg-white/20 p-1.5 backdrop-blur-sm">
          <Plus className="h-5 w-5 text-white" />
        </button>
      </header>

      {/* Snap scroll container */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-scroll snap-y snap-mandatory scrollbar-none"
        style={{ scrollSnapType: "y mandatory" }}
      >
        {videos.length === 0 && (
          <div className="flex h-full w-full snap-start items-center justify-center">
            <div className="text-center text-white/70 px-6">
              <p className="text-lg font-bold mb-2">No clips yet</p>
              <p className="text-sm">Be the first to share an event clip!</p>
              <button onClick={() => navigate("/post")} className="mt-4 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground">
                Post a Video
              </button>
            </div>
          </div>
        )}

        {videos.map((video, index) => {
          const isLiked = !!myLikes?.has(video.target_id);
          const isSaved = favorites.some((f) => f.event_id === video.target_id && f.type === "saved");
          const isReposted = !!myReposts?.has(video.target_id);
          const isFollowing = !!following?.has(video.user_id);
          const isOwn = user?.id === video.user_id;
          const profile = (profiles as Record<string, VideoProfile>)[video.user_id];
          const displayName = profile?.full_name || profile?.username || "User";
          const avatarUrl = profile?.avatar_url;
          const isActive = index === currentIndex;
          const isMuted = mutedVideos.has(video.id);

          return (
            <div
              key={video.id}
              data-index={index}
              className="relative h-full w-full snap-start snap-always flex-shrink-0"
              style={{ height: "100dvh" }}
              onClick={() => handleTap(video.id)}
            >
              {/* 9:16 vertical frame, centered. Only the active clip plays. */}
              <div className="absolute inset-0 flex items-center justify-center">
                {video.video_type === "instagram" ? (
                  <InstagramEmbed
                    url={video.video_url}
                    className="h-full w-full max-w-[calc(100dvh*9/16)]"
                  />
                ) : isYouTubeUrl(video.video_url) ? (
                  <YouTubeEmbed
                    url={video.video_url}
                    autoplay={isActive}
                    muted={isMuted}
                    className="h-full w-full max-w-[calc(100dvh*9/16)] aspect-[9/16]"
                  />
                ) : (
                  <SmartVideo
                    ref={(el) => { videoRefs.current[video.id] = el; }}
                    src={video.video_url}
                    wrapperClassName="h-full w-full max-w-[calc(100dvh*9/16)] aspect-[9/16]"
                    loop
                    playsInline
                    muted={isMuted}
                    preload="metadata"
                  />
                )}
              </div>

              {/* Mute/Paused indicator */}
              {isMuted && isActive && (
                <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 rounded-full bg-black/50 px-3 py-1.5 flex items-center gap-1.5">
                  <VolumeX className="h-3.5 w-3.5 text-white" />
                  <span className="text-[10px] text-white font-medium">Muted · 3 taps to unmute</span>
                </div>
              )}

              {/* Right side action buttons */}
              <div className="absolute bottom-28 right-3 flex flex-col items-center gap-5 z-10" onClick={(e) => e.stopPropagation()}>
                {/* Profile pic + follow button */}
                <div className="relative mb-2">
                  <button onClick={() => navigate("/profile")}>
                    <Avatar className="h-12 w-12 ring-2 ring-white">
                      {avatarUrl && <AvatarImage src={avatarUrl} />}
                      <AvatarFallback className="bg-white/20 text-white text-sm font-bold">
                        {displayName[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                  {!isOwn && (
                    <button
                      onClick={() => handleFollow(video.user_id)}
                      className={`absolute -bottom-2 left-1/2 -translate-x-1/2 flex h-6 w-6 items-center justify-center rounded-full shadow-lg transition-all ${isFollowing ? "bg-white" : "bg-primary"}`}
                      aria-label={isFollowing ? "Unfollow" : "Follow"}
                    >
                      {isFollowing
                        ? <UserCheck className="h-3.5 w-3.5 text-primary" />
                        : <UserPlus className="h-3.5 w-3.5 text-white" />
                      }
                    </button>
                  )}
                </div>

                <button onClick={() => handleLike(video.target_id)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Heart className={`h-6 w-6 transition-all ${isLiked ? "fill-red-500 text-red-500 scale-110" : "text-white"}`} />
                  </div>
                  <LiveLikeCount eventId={video.target_id} />
                </button>
                <button onClick={() => setCommentingVideo(commentingVideo === video.id ? null : video.id)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <MessageCircle className="h-6 w-6 text-white" />
                  </div>
                </button>
                <button onClick={() => handleRepost(video)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Repeat2 className={`h-6 w-6 transition-all ${isReposted ? "text-green-400" : "text-white"}`} />
                  </div>
                </button>
                <button onClick={() => handleShare(video)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Share2 className="h-6 w-6 text-white" />
                  </div>
                </button>
                <button onClick={() => handleSave(video.target_id)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Bookmark className={`h-6 w-6 transition-all ${isSaved ? "fill-primary text-primary" : "text-white"}`} />
                  </div>
                </button>
              </div>

              {/* Bottom info - TikTok style */}
              <div className="absolute bottom-6 left-3 right-16 z-10" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center gap-2 mb-2">
                  <Avatar className="h-9 w-9 ring-1 ring-white/50">
                    {avatarUrl && <AvatarImage src={avatarUrl} />}
                    <AvatarFallback className="bg-white/20 text-white text-xs font-bold">
                      {displayName[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-white drop-shadow-lg">@{profile?.username || displayName}</span>
                    <VerifiedBadge className="h-4 w-4" show={!!profile?.is_verified} />
                  </div>
                </div>
                <p className="text-sm font-semibold text-white drop-shadow-lg">{video.title}</p>
                {video.description && (
                  <p className="text-xs text-white/90 mt-1 line-clamp-3 leading-relaxed drop-shadow-md">{video.description}</p>
                )}
              </div>

              {/* Comment input overlay */}
              {commentingVideo === video.id && (
                <div className="absolute bottom-0 left-0 right-0 z-30 bg-black/80 backdrop-blur-md p-4 safe-area-bottom" onClick={(e) => e.stopPropagation()}>
                  <CommentsPanel item={video} commentText={commentText} setCommentText={setCommentText} onSend={() => handleSendComment(video)} />
                  <div className="flex items-center gap-2 mt-3">
                    <input
                      type="text"
                      placeholder="Add a comment..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendComment(video)}
                      className="flex-1 rounded-full bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/40 outline-none focus:ring-2 focus:ring-primary/50"
                      autoFocus
                    />
                    <button onClick={() => handleSendComment(video)} className="rounded-full bg-primary p-2.5" disabled={!commentText.trim()}>
                      <Send className="h-4 w-4 text-primary-foreground" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Lightweight comment list rendered inside the snap overlay. */
function CommentsPanel({ item, commentText, setCommentText, onSend }: {
  item: HighlightItem;
  commentText: string;
  setCommentText: (s: string) => void;
  onSend: () => void;
}) {
  const { data: comments = [] } = useComments(item.target_id, item.target_kind);
  const userIds = useMemo(() => [...new Set((comments as any[]).map((c) => c.user_id))], [comments]);
  const { data: cProfiles = {} } = useQuery({
    queryKey: ["comment-profiles", userIds],
    queryFn: async () => {
      if (userIds.length === 0) return {} as Record<string, any>;
      const { data } = await supabase.from("profiles").select("id, username, full_name, avatar_url").in("id", userIds);
      const map: Record<string, any> = {};
      (data || []).forEach((p: any) => { map[p.id] = p; });
      return map;
    },
    enabled: userIds.length > 0,
  });
  return (
    <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
      <p className="text-[11px] uppercase tracking-wider text-white/60 font-semibold">
        {(comments as any[]).length} comments
      </p>
      {(comments as any[]).length === 0 && (
        <p className="text-xs text-white/50">Be the first to comment.</p>
      )}
      {(comments as any[]).map((c) => {
        const p = (cProfiles as any)[c.user_id];
        const name = p?.username || p?.full_name || "user";
        return (
          <div key={c.id} className="flex items-start gap-2">
            <Avatar className="h-6 w-6">
              {p?.avatar_url && <AvatarImage src={p.avatar_url} />}
              <AvatarFallback className="bg-white/20 text-white text-[10px]">{name[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="text-xs text-white"><span className="font-bold mr-1">@{name}</span>{c.content}</div>
          </div>
        );
      })}
    </div>
  );
}

export default LivePage;
