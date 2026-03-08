import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Heart, MessageCircle, Share2, Bookmark, Repeat2, Tag } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import type { Event } from "@/data/events";

interface FeedEventCardProps {
  event: Event;
}

const FeedEventCard = ({ event }: FeedEventCardProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: favorites = [] } = useFavorites();
  const toggleFav = useToggleFavorite();

  const [expanded, setExpanded] = useState(false);
  const [comment, setComment] = useState("");
  const [purposing, setPurposing] = useState(false);

  const isLiked = favorites.some((f) => f.event_id === event.id && f.type === "liked");
  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");

  const organizerInitial = (event.organizer || "O")[0].toUpperCase();
  const desc = (event.description || "").slice(0, 1000);
  const truncated = desc.slice(0, 300);
  const needsTruncation = desc.length > 300;

  const handleToggle = (type: "liked" | "saved") => {
    if (!user) { navigate("/auth"); return; }
    toggleFav.mutate({ eventId: event.id, type });
  };

  const handlePurpose = () => {
    if (!user) { navigate("/auth"); return; }
    setPurposing((p) => !p);
  };

  return (
    <div className="rounded-2xl bg-card shadow-sm ring-1 ring-border/40 overflow-hidden">
      {/* ── Organizer header ── */}
      <div className="flex items-center gap-2.5 px-3.5 py-3">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
            {organizerInitial}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-card-foreground truncate">{event.organizer || "Organizer"}</p>
          <p className="text-[10px] text-muted-foreground">{event.category} · {event.date}</p>
        </div>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
          {event.price}
        </span>
      </div>

      {/* ── Title ── */}
      <div className="px-3.5 pb-1">
        <h3
          onClick={() => navigate(`/event/${event.id.split("-")[0]}`)}
          className="text-sm font-bold text-card-foreground cursor-pointer hover:underline leading-snug"
        >
          {event.title}
        </h3>
      </div>

      {/* ── Description (300 chars + see more) ── */}
      {desc && (
        <div className="px-3.5 pb-2">
          <p className="text-xs text-muted-foreground leading-relaxed">
            {expanded ? desc : truncated}
            {needsTruncation && !expanded && (
              <button
                onClick={() => setExpanded(true)}
                className="ml-1 font-semibold text-primary"
              >
                ...see more
              </button>
            )}
            {expanded && needsTruncation && (
              <button
                onClick={() => setExpanded(false)}
                className="ml-1 font-semibold text-primary"
              >
                {" "}see less
              </button>
            )}
          </p>
        </div>
      )}

      {/* ── Image ── */}
      <div
        onClick={() => navigate(`/event/${event.id.split("-")[0]}`)}
        className="relative cursor-pointer mx-3.5 rounded-xl overflow-hidden mb-2"
      >
        <img
          src={event.image}
          alt={event.title}
          className="w-full aspect-[16/10] object-cover"
          loading="lazy"
        />
        {event.isLive && (
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-destructive-foreground shadow-lg">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            Live
          </span>
        )}
        {/* Date / location overlay */}
        <div className="absolute bottom-0 left-0 right-0 px-3 py-2 bg-gradient-to-t from-black/60 to-transparent flex items-center gap-3">
          <span className="flex items-center gap-1 text-[10px] text-white/90">
            <Calendar className="h-3 w-3" />{event.date} · {event.time}
          </span>
          <span className="flex items-center gap-1 text-[10px] text-white/90 truncate max-w-[130px]">
            <MapPin className="h-3 w-3" />{event.location}
          </span>
        </div>
      </div>

      {/* ── Action bar ── */}
      <div className="flex items-center justify-between px-3.5 pb-2">
        {/* Left: like · comment · share · repost · tag */}
        <div className="flex items-center gap-3.5">
          <button onClick={() => handleToggle("liked")} className="transition-transform active:scale-90">
            <Heart className={`h-5 w-5 ${isLiked ? "fill-destructive text-destructive" : "text-muted-foreground"}`} />
          </button>
          <button onClick={() => navigate(`/event/${event.id.split("-")[0]}`)} className="transition-transform active:scale-90">
            <MessageCircle className="h-5 w-5 text-muted-foreground" />
          </button>
          <button className="transition-transform active:scale-90">
            <Share2 className="h-5 w-5 text-muted-foreground" />
          </button>
          <button className="transition-transform active:scale-90">
            <Repeat2 className="h-5 w-5 text-muted-foreground" />
          </button>
          <button className="transition-transform active:scale-90">
            <Tag className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        {/* Right: bookmark + purpose to attend */}
        <div className="flex items-center gap-2">
          <button
            onClick={handlePurpose}
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold border transition-all active:scale-95 ${
              purposing
                ? "bg-primary text-primary-foreground border-primary"
                : "border-primary/50 text-primary bg-primary/5"
            }`}
          >
            {purposing ? "✓ Attending" : "Purpose to Attend"}
          </button>
          <button onClick={() => handleToggle("saved")} className="transition-transform active:scale-90">
            <Bookmark className={`h-5 w-5 ${isSaved ? "fill-primary text-primary" : "text-muted-foreground"}`} />
          </button>
        </div>
      </div>

      {/* ── Likes count ── */}
      <div className="px-3.5 pb-1">
        <p className="text-[11px] font-semibold text-card-foreground">
          {event.goingCount} going · {event.rsvpCount} interested
        </p>
      </div>

      {/* ── Comment input ── */}
      <div className="border-t border-border/40 px-3.5 py-2.5 flex items-center gap-2">
        <Input
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Write a comment..."
          className="h-8 border-0 bg-muted/50 text-xs placeholder:text-muted-foreground/60 focus-visible:ring-1"
        />
        {comment.trim() && (
          <button className="text-xs font-bold text-primary whitespace-nowrap">Post</button>
        )}
      </div>
    </div>
  );
};

export default FeedEventCard;
