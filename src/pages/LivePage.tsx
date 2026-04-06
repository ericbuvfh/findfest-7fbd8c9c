import { ArrowLeft, Heart, MessageCircle, Share2, Bookmark, Plus } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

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
  const { data: favorites = [] } = useFavorites();
  const toggleFav = useToggleFavorite();
  const containerRef = useRef<HTMLDivElement>(null);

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

  // Fetch profiles for video creators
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
    }
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <header className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5 text-white" />
        </button>
        <h1 className="font-display text-lg font-bold text-white">Live & Clips</h1>
        <button onClick={() => navigate("/post")} className="rounded-full bg-white/20 p-1.5 backdrop-blur-sm">
          <Plus className="h-5 w-5 text-white" />
        </button>
      </header>

      {/* Snap scroll container */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-scroll snap-y snap-mandatory"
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

        {videos.map((video) => {
          const ytId = extractYouTubeId(video.video_url);
          const isLiked = favorites.some((f) => f.event_id === video.id && f.type === "liked");
          const isSaved = favorites.some((f) => f.event_id === video.id && f.type === "saved");
          const profile = (profiles as Record<string, VideoProfile>)[video.user_id];
          const displayName = profile?.full_name || profile?.username || "User";
          const avatarUrl = profile?.avatar_url;

          return (
            <div
              key={video.id}
              className="relative h-full w-full snap-start snap-always flex-shrink-0"
              style={{ height: "100dvh" }}
            >
              {/* Video - unmuted by default */}
              {ytId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&controls=0&modestbranding=1&rel=0&playsinline=1&mute=0`}
                  title={video.title}
                  className="absolute inset-0 h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={video.video_url}
                  className="absolute inset-0 h-full w-full object-cover"
                  autoPlay
                  loop
                  playsInline
                />
              )}

              {/* Right side action buttons */}
              <div className="absolute bottom-28 right-3 flex flex-col items-center gap-5 z-10">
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
                    <Heart className={`h-6 w-6 ${isLiked ? "fill-red-500 text-red-500" : "text-white"}`} />
                  </div>
                </button>
                <button className="flex flex-col items-center gap-1">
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
                    <Bookmark className={`h-6 w-6 ${isSaved ? "fill-primary text-primary" : "text-white"}`} />
                  </div>
                </button>
              </div>

              {/* Bottom info - profile + description */}
              <div className="absolute bottom-8 left-3 right-16 z-10">
                <div className="flex items-center gap-2 mb-2">
                  <Avatar className="h-8 w-8 ring-1 ring-white/50">
                    {avatarUrl && <AvatarImage src={avatarUrl} />}
                    <AvatarFallback className="bg-white/20 text-white text-xs font-bold">
                      {displayName[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-bold text-white drop-shadow-lg">@{profile?.username || displayName}</span>
                </div>
                <p className="text-sm font-semibold text-white drop-shadow-lg">{video.title}</p>
                {video.description && <p className="text-xs text-white/80 mt-0.5 line-clamp-2">{video.description}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LivePage;
