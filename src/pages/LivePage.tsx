import { ArrowLeft, Heart, MessageCircle, Share2, Bookmark, Plus, Volume2, VolumeX, Repeat2 } from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";
import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";

interface VideoItem {
  id: string;
  title: string;
  video_url: string;
  video_type: string;
  user_id: string;
  description?: string;
  created_at: string;
}

interface VideoProfile {
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
}

const extractYouTubeId = (url: string): string | null => {
  const patterns = [
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]+)/,
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]+)/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
};

const LivePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: favorites = [] } = useFavorites();
  const toggleFav = useToggleFavorite();
  const queryClient = useQueryClient();
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mutedVideos, setMutedVideos] = useState<Set<string>>(new Set());
  const [pausedVideos, setPausedVideos] = useState<Set<string>>(new Set());
  const [commentingVideo, setCommentingVideo] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const tapCountRef = useRef<Record<string, { count: number; timer: ReturnType<typeof setTimeout> | null }>>({});

  const { data: videos = [] } = useQuery({
    queryKey: ["videos"],
    queryFn: async () => {
      const { data } = await supabase
        .from("videos" as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      return (data || []) as unknown as VideoItem[];
    },
  });

  const userIds = [...new Set(videos.map((v) => v.user_id))];
  const { data: profiles = {} } = useQuery({
    queryKey: ["video-profiles", userIds],
    queryFn: async () => {
      if (userIds.length === 0) return {};
      const { data } = await supabase.from("profiles").select("id, full_name, username, avatar_url").in("id", userIds);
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
          }
        });
      },
      { root: container, threshold: 0.6 }
    );
    const items = container.querySelectorAll("[data-index]");
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [videos]);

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

  const handleLike = (videoId: string) => {
    if (!user) { navigate("/auth"); return; }
    toggleFav.mutate({ eventId: videoId, type: "liked" });
  };

  const handleSave = (videoId: string) => {
    if (!user) { navigate("/auth"); return; }
    toggleFav.mutate({ eventId: videoId, type: "saved" });
  };

  const handleShare = async (video: VideoItem) => {
    const url = video.video_url;
    if (navigator.share) {
      try { await navigator.share({ title: video.title, url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied!" });
    }
  };

  const handleComment = async (videoId: string) => {
    if (!user) { navigate("/auth"); return; }
    if (!commentText.trim()) return;
    await supabase.from("comments").insert({
      event_id: videoId,
      user_id: user.id,
      content: commentText.trim(),
    });
    setCommentText("");
    setCommentingVideo(null);
    toast({ title: "Comment posted!" });
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5 text-white" />
        </button>
        <h1 className="font-display text-lg font-bold text-white animate-pulse">
          <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 bg-clip-text text-transparent">Live & Clips</span>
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
          const ytId = extractYouTubeId(video.video_url);
          const isLiked = favorites.some((f) => f.event_id === video.id && f.type === "liked");
          const isSaved = favorites.some((f) => f.event_id === video.id && f.type === "saved");
          const profile = (profiles as Record<string, VideoProfile>)[video.user_id];
          const displayName = profile?.full_name || profile?.username || "User";
          const avatarUrl = profile?.avatar_url;
          const isActive = index === currentIndex;
          const isMuted = mutedVideos.has(video.id);
          const isPaused = pausedVideos.has(video.id);

          return (
            <div
              key={video.id}
              data-index={index}
              className="relative h-full w-full snap-start snap-always flex-shrink-0"
              style={{ height: "100dvh" }}
              onClick={() => handleTap(video.id)}
            >
              {/* Video - only active one plays */}
              {ytId ? (
                isActive && !isPaused ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&controls=0&modestbranding=1&rel=0&playsinline=1&mute=${isMuted ? 1 : 0}&enablejsapi=1`}
                    title={video.title}
                    className="absolute inset-0 h-full w-full pointer-events-none"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="absolute inset-0 h-full w-full bg-black flex items-center justify-center">
                    <img
                      src={`https://img.youtube.com/vi/${ytId}/0.jpg`}
                      alt={video.title}
                      className="h-full w-full object-cover opacity-60"
                    />
                    {isPaused && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="h-16 w-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                          <div className="ml-1 w-0 h-0 border-t-[12px] border-b-[12px] border-l-[20px] border-transparent border-l-white" />
                        </div>
                      </div>
                    )}
                  </div>
                )
              ) : (
                <video
                  src={video.video_url}
                  className="absolute inset-0 h-full w-full object-cover"
                  autoPlay={isActive && !isPaused}
                  loop
                  playsInline
                  muted={isMuted}
                />
              )}

              {/* Mute/Paused indicator */}
              {isMuted && isActive && (
                <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 rounded-full bg-black/50 px-3 py-1.5 flex items-center gap-1.5">
                  <VolumeX className="h-3.5 w-3.5 text-white" />
                  <span className="text-[10px] text-white font-medium">Muted · 3 taps to unmute</span>
                </div>
              )}

              {/* Right side action buttons */}
              <div className="absolute bottom-28 right-3 flex flex-col items-center gap-5 z-10" onClick={(e) => e.stopPropagation()}>
                {/* Profile pic */}
                <button onClick={() => navigate("/profile")} className="mb-2">
                  <Avatar className="h-12 w-12 ring-2 ring-white">
                    {avatarUrl && <AvatarImage src={avatarUrl} />}
                    <AvatarFallback className="bg-white/20 text-white text-sm font-bold">
                      {displayName[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </button>

                <button onClick={() => handleLike(video.id)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Heart className={`h-6 w-6 transition-all ${isLiked ? "fill-red-500 text-red-500 scale-110" : "text-white"}`} />
                  </div>
                </button>
                <button onClick={() => setCommentingVideo(commentingVideo === video.id ? null : video.id)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <MessageCircle className="h-6 w-6 text-white" />
                  </div>
                </button>
                <button onClick={() => handleShare(video)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Share2 className="h-6 w-6 text-white" />
                  </div>
                </button>
                <button onClick={() => handleSave(video.id)} className="flex flex-col items-center gap-1">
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
                    <BadgeCheck className="h-4 w-4 text-blue-400 fill-blue-400" />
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
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Add a comment..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleComment(video.id)}
                      className="flex-1 rounded-full bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/40 outline-none focus:ring-2 focus:ring-primary/50"
                      autoFocus
                    />
                    <button onClick={() => handleComment(video.id)} className="rounded-full bg-primary p-2.5">
                      <MessageCircle className="h-4 w-4 text-primary-foreground" />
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

export default LivePage;
