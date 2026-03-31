import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Heart, Share2, Bookmark } from "lucide-react";
import { useState, useMemo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import type { Event } from "@/data/events";

interface FeedEventCardProps {
  event: Event & { organizerAvatar?: string | null };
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

const FeedEventCard = ({ event }: FeedEventCardProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: favorites = [] } = useFavorites();
  const toggleFav = useToggleFavorite();
  const [expanded, setExpanded] = useState(false);

  const isLiked = favorites.some((f) => f.event_id === event.id && f.type === "liked");
  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");
  const countdown = useMemo(() => getCountdown(event.date), [event.date]);
  const isFree = !event.price || event.price === "Free" || event.price === "free";

  const organizerInitial = (event.organizer || "O")[0].toUpperCase();
  const desc = (event.description || "").slice(0, 1000);
  const truncated = desc.length > 250 ? desc.slice(0, 250) : desc;
  const needsTruncation = desc.length > 250;

  const handleToggle = (type: "liked" | "saved") => {
    if (!user) { navigate("/auth"); return; }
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
    <div className="rounded-2xl bg-card shadow-sm ring-1 ring-border/40 overflow-hidden">
      {/* Organizer header */}
      <div className="flex items-center gap-2.5 px-3.5 py-3">
        <Avatar className="h-9 w-9">
          {event.organizerAvatar && <AvatarImage src={event.organizerAvatar} />}
          <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
            {organizerInitial}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-card-foreground truncate">{event.organizer || "Organizer"}</p>
          <p className="text-[10px] text-muted-foreground">{event.category} · {event.date}</p>
        </div>
      </div>

      {/* Image - 4:3 ratio */}
      <div onClick={goToEvent} className="relative cursor-pointer">
        <img src={event.image} alt={event.title} className="w-full aspect-[4/3] object-cover" loading="lazy" />
        
        {/* Countdown top-right */}
        {countdown && (
          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
            {countdown}
          </span>
        )}
        
        {/* Price badge bottom-left - red circle */}
        <span className="absolute bottom-3 left-3 flex h-11 w-11 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-white shadow-lg">
          {isFree ? "FREE!" : event.price.replace("KSh ", "")}
        </span>

        {event.isLive && (
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-destructive-foreground shadow-lg">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            Live
          </span>
        )}
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1">
        <div className="flex items-center gap-4">
          <button onClick={() => handleToggle("liked")} className="transition-transform active:scale-90">
            <Heart className={`h-5 w-5 ${isLiked ? "fill-destructive text-destructive" : "text-muted-foreground"}`} />
          </button>
          <button onClick={handleShare} className="transition-transform active:scale-90">
            <Share2 className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <button onClick={() => handleToggle("saved")} className="transition-transform active:scale-90">
          <Bookmark className={`h-5 w-5 ${isSaved ? "fill-primary text-primary" : "text-muted-foreground"}`} />
        </button>
      </div>

      {/* Content */}
      <div className="px-3.5 pb-3">
        <p className="text-[11px] font-semibold text-card-foreground mb-0.5">
          {event.goingCount} going · {event.rsvpCount} interested
        </p>
        <h3 onClick={goToEvent} className="text-sm font-bold text-card-foreground cursor-pointer hover:underline">
          {event.title}
        </h3>

        {desc && (
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            {expanded ? desc : truncated}
            {needsTruncation && !expanded && (
              <button onClick={() => setExpanded(true)} className="ml-1 inline-flex items-center gap-0.5 font-semibold text-primary">
                ...read more
              </button>
            )}
            {expanded && needsTruncation && (
              <button onClick={() => setExpanded(false)} className="ml-1 inline-flex items-center gap-0.5 font-semibold text-primary">
                less
              </button>
            )}
          </p>
        )}

        <div className="mt-2 space-y-1">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <Calendar className="h-3 w-3 text-primary" />
            <span>{event.date} · {event.time}</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <MapPin className="h-3 w-3 text-primary" />
            <span className="truncate max-w-[200px]">{event.location}</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            By <span className="font-medium text-card-foreground">{event.organizer || "Organizer"}</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default FeedEventCard;
