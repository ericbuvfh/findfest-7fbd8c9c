import { ArrowLeft, Heart, MessageCircle, Share2, Bookmark, Play } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";

interface VideoItem {
  id: string;
  title: string;
  videoId: string;
  channel: string;
  likes: number;
}

// Curated event-related YouTube Shorts
const eventVideos: VideoItem[] = [
  { id: "1", title: "Best Music Festival Moments 🎶", videoId: "dQw4w9WgXcQ", channel: "Festival Vibes", likes: 12400 },
  { id: "2", title: "Incredible Concert Energy! 🔥", videoId: "kJQP7kiw5Fk", channel: "Live Music", likes: 8900 },
  { id: "3", title: "Beach Party Highlights", videoId: "RgKAFK5djSk", channel: "Party Scene", likes: 15200 },
  { id: "4", title: "Street Food Festival Tour 🍔", videoId: "JGwWNGJdvx8", channel: "Foodie Events", likes: 6700 },
  { id: "5", title: "DJ Set at Sunset 🌅", videoId: "fJ9rUzIMcZQ", channel: "EDM Live", likes: 21000 },
];

const LivePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: favorites = [] } = useFavorites();
  const toggleFav = useToggleFavorite();
  const [activeVideo, setActiveVideo] = useState(0);

  const handleLike = (videoId: string) => {
    if (!user) { navigate("/auth"); return; }
    toggleFav.mutate({ eventId: videoId, type: "liked" });
  };

  const handleSave = (videoId: string) => {
    if (!user) { navigate("/auth"); return; }
    toggleFav.mutate({ eventId: videoId, type: "saved" });
  };

  const handleShare = async (video: VideoItem) => {
    const url = `https://youtube.com/shorts/${video.videoId}`;
    if (navigator.share) {
      try { await navigator.share({ title: video.title, url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url);
    }
  };

  return (
    <div className="min-h-screen bg-black pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-4 py-3 bg-black/80 backdrop-blur-lg">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5 text-white" />
        </button>
        <h1 className="font-display text-lg font-bold text-white">Live & Clips</h1>
        <div className="w-5" />
      </header>

      {/* Video Feed */}
      <div className="space-y-4 px-2">
        {eventVideos.map((video, i) => (
          <motion.div
            key={video.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="relative overflow-hidden rounded-2xl bg-card/10"
          >
            {/* YouTube iframe */}
            <div className="relative w-full" style={{ aspectRatio: "9/16", maxHeight: "70vh" }}>
              <iframe
                src={`https://www.youtube.com/embed/${video.videoId}?autoplay=0&loop=1&controls=1&modestbranding=1&rel=0&playsinline=1`}
                title={video.title}
                className="h-full w-full rounded-2xl"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            </div>

            {/* Overlay actions */}
            <div className="absolute bottom-4 right-3 flex flex-col items-center gap-5">
              <button onClick={() => handleLike(video.id)} className="flex flex-col items-center gap-1">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                  <Heart className="h-5 w-5 text-white" />
                </div>
                <span className="text-[10px] font-semibold text-white">{(video.likes / 1000).toFixed(1)}K</span>
              </button>
              <button className="flex flex-col items-center gap-1">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                  <MessageCircle className="h-5 w-5 text-white" />
                </div>
                <span className="text-[10px] font-semibold text-white">Chat</span>
              </button>
              <button onClick={() => handleShare(video)} className="flex flex-col items-center gap-1">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                  <Share2 className="h-5 w-5 text-white" />
                </div>
                <span className="text-[10px] font-semibold text-white">Share</span>
              </button>
              <button onClick={() => handleSave(video.id)} className="flex flex-col items-center gap-1">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur-sm">
                  <Bookmark className="h-5 w-5 text-white" />
                </div>
                <span className="text-[10px] font-semibold text-white">Save</span>
              </button>
            </div>

            {/* Bottom info */}
            <div className="absolute bottom-4 left-3 right-16">
              <p className="text-sm font-bold text-white drop-shadow-lg">{video.title}</p>
              <p className="text-xs text-white/70">@{video.channel}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default LivePage;
