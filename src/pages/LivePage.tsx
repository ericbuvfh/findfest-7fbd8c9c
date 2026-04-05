import { ArrowLeft, Heart, MessageCircle, Share2, Bookmark, Plus } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

interface VideoItem {
  id: string;
  title: string;
  video_url: string;
  video_type: string;
  user_id: string;
  description?: string;
  created_at: string;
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

          return (
            <div
              key={video.id}
              className="relative h-full w-full snap-start snap-always flex-shrink-0"
              style={{ height: "100dvh" }}
            >
              {/* Video */}
              {ytId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&controls=1&modestbranding=1&rel=0&playsinline=1&mute=1`}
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
                  muted
                  playsInline
                />
              )}

              {/* Overlay actions */}
              <div className="absolute bottom-20 right-3 flex flex-col items-center gap-5 z-10">
                <button onClick={() => handleLike(video.id)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Heart className={`h-5 w-5 ${isLiked ? "fill-red-500 text-red-500" : "text-white"}`} />
                  </div>
                </button>
                <button className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <MessageCircle className="h-5 w-5 text-white" />
                  </div>
                </button>
                <button onClick={() => handleShare(video)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Share2 className="h-5 w-5 text-white" />
                  </div>
                </button>
                <button onClick={() => handleSave(video.id)} className="flex flex-col items-center gap-1">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                    <Bookmark className={`h-5 w-5 ${isSaved ? "fill-primary text-primary" : "text-white"}`} />
                  </div>
                </button>
              </div>

              {/* Bottom info */}
              <div className="absolute bottom-6 left-3 right-16 z-10">
                <p className="text-sm font-bold text-white drop-shadow-lg">{video.title}</p>
                {video.description && <p className="text-xs text-white/70 mt-0.5 line-clamp-2">{video.description}</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LivePage;
