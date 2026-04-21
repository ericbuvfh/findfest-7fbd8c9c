import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Heart, Share2, Bookmark, MessageCircle, Repeat2 } from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";
import { useState, useMemo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import type { Event } from "@/data/events";

interface FeedEventCardProps {
  event: Event & { organizerAvatar?: string | null; videoUrl?: string | null; organizerVerified?: boolean };
}

const getCountdown = (dateStr: string): string | null => {
  try {
    if (!dateStr || dateStr.toLowerCase() === "today") return "Today";
    if (dateStr.toLowerCase() === "tomorrow") return "1d";
    const target = new Date(dateStr);
    if (isNaN(target.getTime())) return null;
    const now = new Date();
    const diff = target.getTime() - now.getTime();
    if (diff < 0) return null;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return "Today";
    if (days === 1) return "1d";
    if (days < 30) return `${days}d`;
    return `${Math.floor(days / 30)}mo`;
  } catch { return null; }
};

const getYouTubeId = (url: string): string | null => {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
};

const FeedEventCard = ({ event }: FeedEventCardProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: favorites = [] } = useFavorites();
  const toggleFav = useToggleFavorite();
  const [expanded, setExpanded] = useState(false);
  const [likeAnim, setLikeAnim] = useState(false);

  const isLiked = favorites.some((f) => f.event_id === event.id && f.type === "liked");
  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");
  const countdown = useMemo(() => getCountdown(event.date), [event.date]);
  const isFree = !event.price || event.price === "Free" || event.price === "free";
  const ytId = useMemo(() => (event.videoUrl ? getYouTubeId(event.videoUrl) : null), [event.videoUrl]);

  const organizerInitial = (event.organizer || "O")[0].toUpperCase();
  const desc = (event.description || "").slice(0, 250);
  const truncated = desc.length > 180 ? desc.slice(0, 180) : desc;
  const needsTruncation = desc.length > 180;

  const handleToggle = (type: "liked" | "saved") => {
    if (!user) { navigate("/auth"); return; }
    if (type === "liked") {
      setLikeAnim(true);
      setTimeout(() => setLikeAnim(false), 300);
    }
    toggleFav.mutate({ eventId: event.id, type });
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/event/${event.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: event.title, text: `Check out ${event.title} on FindFest!`, url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url);
    }
  };

  const goToEvent = () => navigate(`/event/${event.id}`);

  return (
    <div className="bg-card border-b border-border/40">
      {/* Organizer header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <Avatar className="h-10 w-10 ring-2 ring-primary/20">
          {event.organizerAvatar && <AvatarImage src={event.organizerAvatar} />}
          <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
            {organizerInitial}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <p className="text-sm font-semibold text-card-foreground truncate">{event.organizer || "Organizer"}</p>
            <VerifiedBadge className="h-4 w-4 flex-shrink-0" show={!!event.organizerVerified} />
          </div>
          <p className="text-[11px] text-muted-foreground">{event.category} · {event.location}</p>
        </div>
        {countdown && (
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
            {countdown}
          </span>
        )}
      </div>

      {/* Image or 16:9 video */}
      <div onClick={ytId ? undefined : goToEvent} className="relative cursor-pointer">
        {ytId ? (
          <div className="relative aspect-video w-full bg-black">
            <iframe
              src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`}
              title={event.title}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <img src={event.image} alt={event.title} className="w-full aspect-[4/3] object-cover" loading="lazy" />
        )}

        {/* Price badge bottom-right */}
        <span className={`absolute bottom-3 right-3 rounded-lg px-3 py-1.5 text-xs font-bold shadow-lg backdrop-blur-sm ${isFree ? "bg-accent text-accent-foreground" : "bg-destructive text-white"}`}>
          {isFree ? "FREE" : event.price}
        </span>

        {event.isLive && (
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-destructive-foreground shadow-lg">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            Live
          </span>
        )}
      </div>

      {/* Action bar - social style */}
      <div className="flex items-center justify-between px-4 pt-3 pb-1">
        <div className="flex items-center gap-5">
          <button onClick={() => handleToggle("liked")} className={`transition-transform active:scale-90 ${likeAnim ? "scale-125" : ""}`}>
            <Heart className={`h-6 w-6 ${isLiked ? "fill-destructive text-destructive" : "text-foreground"}`} />
          </button>
          <button onClick={goToEvent} className="transition-transform active:scale-90">
            <MessageCircle className="h-6 w-6 text-foreground" />
          </button>
          <button onClick={handleShare} className="transition-transform active:scale-90">
            <Share2 className="h-6 w-6 text-foreground" />
          </button>
          <button onClick={handleShare} className="transition-transform active:scale-90">
            <Repeat2 className="h-6 w-6 text-foreground" />
          </button>
        </div>
        <button onClick={() => handleToggle("saved")} className="transition-transform active:scale-90">
          <Bookmark className={`h-6 w-6 ${isSaved ? "fill-primary text-primary" : "text-foreground"}`} />
        </button>
      </div>

      {/* Engagement stats */}
      <div className="px-4 pt-1">
        <p className="text-sm font-semibold text-card-foreground">
          {event.goingCount} going · {event.rsvpCount} interested
        </p>
      </div>

      {/* Content */}
      <div className="px-4 pb-3 pt-1">
        <h3 onClick={goToEvent} className="text-sm font-bold text-card-foreground cursor-pointer">
          {event.title}
        </h3>

        {desc && (
          <p className="mt-1 text-[13px] text-muted-foreground leading-relaxed">
            {expanded ? desc : truncated}
            {needsTruncation && !expanded && (
              <button onClick={() => setExpanded(true)} className="ml-1 font-semibold text-primary">
                ...more
              </button>
            )}
          </p>
        )}

        <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{event.date} · {event.time}</span>
          <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{event.location}</span>
        </div>
      </div>
    </div>
  );
};

export default FeedEventCard;
