import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Share2, Bookmark, Heart, Sparkles, MessageCircle, Repeat2, CheckCircle2, Ticket } from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";
import EventMedia from "@/components/EventMedia";
import { useState, useMemo, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import { useMyLikes, useToggleLike } from "@/hooks/useLikes";
import { useToggleRepost, useMyReposts } from "@/hooks/useSocial";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { Event } from "@/data/events";

interface FeedEventCardProps {
  event: Event & {
    organizerAvatar?: string | null;
    videoFile?: string | null;
    slideshowData?: { frames?: { url: string }[]; duration?: number } | null;
    organizerVerified?: boolean;
    likesCount?: number;
    ownerId?: string;
    ticketLink?: string | null;
  };
  /** When true (home feed), hide long description + duplicate location row. */
  compactInfo?: boolean;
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

const FeedEventCard = ({ event, compactInfo = true }: FeedEventCardProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: favorites = [] } = useFavorites();
  const toggleFav = useToggleFavorite();
  const { data: myLikes } = useMyLikes();
  const toggleLike = useToggleLike();
  const { data: myReposts } = useMyReposts();
  const toggleRepost = useToggleRepost();
  const [attendState, setAttendState] = useState<"" | "interested" | "going">("");
  const [counts, setCounts] = useState<{ comments: number; reposts: number }>({ comments: 0, reposts: 0 });

  useEffect(() => {
    let active = true;
    (async () => {
      const [c, r] = await Promise.all([
        supabase.from("comments" as any).select("id", { count: "exact", head: true }).eq("target_id", event.id).eq("target_kind", "event"),
        supabase.from("reposts" as any).select("id", { count: "exact", head: true }).eq("target_id", event.id).eq("target_kind", "event"),
      ]);
      if (active) setCounts({ comments: c.count ?? 0, reposts: r.count ?? 0 });
    })();
    return () => { active = false; };
  }, [event.id]);

  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");
  const isLiked = !!myLikes?.has(event.id);
  const isReposted = !!myReposts?.has(event.id);
  const countdown = useMemo(() => getCountdown(event.date), [event.date]);
  const isFree = !event.price || event.price === "Free" || event.price === "free";

  const organizerInitial = (event.organizer || "O")[0].toUpperCase();
  const desc = (event.description || "").slice(0, 250);

  const handleSave = () => {
    if (!user) { navigate("/auth"); return; }
    toggleFav.mutate({ eventId: event.id, type: "saved" });
  };

  const handleLike = () => {
    if (!user) { navigate("/auth"); return; }
    toggleLike.mutate(event.id);
  };

  const handleRepost = () => {
    if (!user) { navigate("/auth"); return; }
    toggleRepost.mutate({ targetId: event.id, targetKind: "event" });
  };

  const handleComment = () => navigate(`/event/${event.id}#comments`);

  const handleInterested = async () => {
    if (!user) { navigate("/auth"); return; }
    if (attendState) return;
    setAttendState("interested");
    try {
      await supabase.from("rsvps").upsert(
        { event_id: event.id, user_id: user.id, status: "interested" },
        { onConflict: "event_id,user_id" as never }
      );
      toast({ title: "Marked as interested", description: "We'll keep you posted." });
    } catch {
      setAttendState("");
      toast({ title: "Could not save", description: "Please try again.", variant: "destructive" });
    }
  };

  const handleRsvp = async () => {
    if (!user) { navigate("/auth"); return; }
    setAttendState("going");
    try {
      await supabase.from("rsvps").upsert(
        { event_id: event.id, user_id: user.id, status: "going" },
        { onConflict: "event_id,user_id" as never }
      );
      if (event.ownerId && event.ownerId !== user.id) {
        await supabase.rpc("notify_event_owner" as any, {
          _event_id: event.id,
          _type: "rsvp",
          _title: "New RSVP for your event!",
          _message: `Someone just RSVP'd to "${event.title}"`,
        });
      }
      toast({ title: "RSVP confirmed!", description: "The organizer has been notified." });
    } catch {
      setAttendState("");
      toast({ title: "Could not RSVP", description: "Please try again.", variant: "destructive" });
    }
  };

  const handleBook = () => {
    if (event.ticketLink) {
      window.open(event.ticketLink, "_blank", "noopener,noreferrer");
    } else {
      navigate(`/event/${event.id}`);
    }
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
    <div className="bg-card border-b border-border/40 lg:rounded-xl lg:border lg:border-border/50 lg:shadow-sm">
      {/* Organizer header (Facebook style) */}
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
          <p className="text-[11px] text-muted-foreground">
            {event.category}
            {countdown ? ` · ${countdown}` : ""}
          </p>
        </div>
        {event.isLive && (
          <span className="flex items-center gap-1 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-destructive-foreground">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-destructive-foreground" />
            Live
          </span>
        )}
      </div>

      {/* Post text ABOVE the image — Facebook style */}
      <div className="px-4 pb-2.5 space-y-1.5">
        <h3 onClick={goToEvent} className="cursor-pointer text-sm font-extrabold uppercase leading-snug tracking-wide text-card-foreground">
          {event.title}
        </h3>
        {desc && (
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            {desc}
            {(event.description || "").length > 250 && (
              <button onClick={goToEvent} className="ml-1 font-semibold text-primary">
                see more
              </button>
            )}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{event.date}{event.time ? ` · ${event.time}` : ""}</span>
          {!compactInfo && event.location && (
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{event.location}</span>
          )}
          <span className="font-semibold text-foreground">{event.goingCount} going</span>
        </div>
      </div>

      {/* Poster image */}
      <div onClick={goToEvent} className="relative cursor-pointer">
        <EventMedia imageUrl={event.image} title={event.title} />
        <span className={`absolute bottom-3 right-3 rounded-lg px-3 py-1.5 text-xs font-bold shadow-lg backdrop-blur-sm ${isFree ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground"}`}>
          {isFree ? "FREE" : event.price}
        </span>
      </div>

      {/* Small action buttons at the end */}
      <div className="flex items-center gap-2 px-4 py-2.5">
        <button
          onClick={handleInterested}
          disabled={attendState === "interested"}
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition-all active:scale-95 ${
            attendState === "interested" ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
          }`}
        >
          <Sparkles className="h-3 w-3" />
          {attendState === "interested" ? "Interested" : "Attend"}
        </button>
        <button
          onClick={handleRsvp}
          disabled={attendState === "going"}
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold transition-all active:scale-95 ${
            attendState === "going" ? "bg-accent text-accent-foreground" : "bg-secondary text-secondary-foreground"
          }`}
        >
          <CheckCircle2 className="h-3 w-3" />
          {attendState === "going" ? "RSVP'd" : "RSVP"}
        </button>
        <button
          onClick={handleBook}
          className="flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-[10px] font-bold text-destructive-foreground transition-all active:scale-95"
        >
          <Ticket className="h-3 w-3" />
          Book
        </button>
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={handleShare} aria-label="Share" className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted active:scale-95">
            <Share2 className="h-4 w-4" />
          </button>
          <button onClick={handleSave} aria-label="Save" className="rounded-full p-1.5 transition-colors hover:bg-muted active:scale-95">
            <Bookmark className={`h-4 w-4 ${isSaved ? "fill-primary text-primary" : "text-muted-foreground"}`} />
          </button>
        </div>
      </div>
    </div>
  );
};


export default FeedEventCard;
