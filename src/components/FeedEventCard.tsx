import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Heart, MessageCircle, Share2, Bookmark, ChevronDown } from "lucide-react";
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

  const isLiked = favorites.some((f) => f.event_id === event.id && f.type === "liked");
  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");

  const organizerInitial = (event.organizer || "O")[0].toUpperCase();
  const desc = (event.description || "").slice(0, 1000);
  const truncated = desc.length > 250 ? desc.slice(0, 250) : desc;
  const needsTruncation = desc.length > 250;

  const handleToggle = (type: "liked" | "saved") => {
    if (!user) {
      navigate("/auth");
      return;
    }
    toggleFav.mutate({ eventId: event.id, type });
  };

  return (
    <div className="rounded-2xl bg-card shadow-sm ring-1 ring-border/40 overflow-hidden">
      {/* Organizer header */}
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

      {/* Image */}
      <div
        onClick={() => navigate(`/event/${event.id.split("-")[0]}`)}
        className="relative cursor-pointer"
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
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1">
        <div className="flex items-center gap-4">
          <button
            onClick={() => handleToggle("liked")}
            className="transition-transform active:scale-90"
          >
            <Heart
              className={`h-5 w-5 ${isLiked ? "fill-destructive text-destructive" : "text-muted-foreground"}`}
            />
          </button>
          <button
            onClick={() => navigate(`/event/${event.id.split("-")[0]}`)}
            className="transition-transform active:scale-90"
          >
            <MessageCircle className="h-5 w-5 text-muted-foreground" />
          </button>
          <button className="transition-transform active:scale-90">
            <Share2 className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <button
          onClick={() => handleToggle("saved")}
          className="transition-transform active:scale-90"
        >
          <Bookmark
            className={`h-5 w-5 ${isSaved ? "fill-primary text-primary" : "text-muted-foreground"}`}
          />
        </button>
      </div>

      {/* Content */}
      <div className="px-3.5 pb-2">
        <p className="text-[11px] font-semibold text-card-foreground mb-0.5">
          {event.goingCount} going · {event.rsvpCount} interested
        </p>
        <h3
          onClick={() => navigate(`/event/${event.id.split("-")[0]}`)}
          className="text-sm font-bold text-card-foreground cursor-pointer hover:underline"
        >
          {event.title}
        </h3>

        {/* Description - truncated */}
        {desc && (
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            {expanded ? desc : truncated}
            {needsTruncation && !expanded && (
              <button
                onClick={() => setExpanded(true)}
                className="ml-1 inline-flex items-center gap-0.5 font-semibold text-primary"
              >
                ...more
              </button>
            )}
            {expanded && needsTruncation && (
              <button
                onClick={() => setExpanded(false)}
                className="ml-1 inline-flex items-center gap-0.5 font-semibold text-primary"
              >
                less
              </button>
            )}
          </p>
        )}

        <div className="mt-1.5 flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3 text-primary" />
            {event.date} · {event.time}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="h-3 w-3 text-primary" />
            <span className="truncate max-w-[140px]">{event.location}</span>
          </span>
        </div>
      </div>

      {/* Comment input */}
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
