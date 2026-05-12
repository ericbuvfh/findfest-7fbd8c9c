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
          <p className="text-[11px] text-muted-foreground">{event.category}</p>
        </div>
        {countdown && (
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold text-primary">
            {countdown}
          </span>
        )}
      </div>

      {/* Media: video > slideshow > image, all 16:9 */}
      <div onClick={goToEvent} className="relative cursor-pointer">
        <EventMedia
          videoFile={event.videoFile}
          slideshowData={event.slideshowData}
          imageUrl={event.image}
          title={event.title}
          autoplayInView
        />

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

      {/* Action bar - social style with real like */}
      <div className="flex items-center justify-between px-4 pt-3 pb-1">
        <div className="flex items-center gap-4">
          <button onClick={handleLike} aria-label="Like" className="flex items-center gap-1 transition-transform active:scale-90">
            <Heart className={`h-6 w-6 ${isLiked ? "fill-destructive text-destructive" : "text-foreground"}`} />
            <span className="text-xs font-semibold text-foreground">{event.likesCount ?? 0}</span>
          </button>
          <button onClick={handleComment} aria-label="Comment" className="flex items-center gap-1 transition-transform active:scale-90">
            <MessageCircle className="h-6 w-6 text-foreground" />
            <span className="text-xs font-semibold text-foreground">{counts.comments}</span>
          </button>
          <button onClick={handleRepost} aria-label="Repost" className="flex items-center gap-1 transition-transform active:scale-90">
            <Repeat2 className={`h-6 w-6 ${isReposted ? "text-accent" : "text-foreground"}`} />
            <span className="text-xs font-semibold text-foreground">{counts.reposts}</span>
          </button>
          <button onClick={handleShare} aria-label="Share" className="transition-transform active:scale-90">
            <Share2 className="h-6 w-6 text-foreground" />
          </button>
        </div>
        <button onClick={handleSave} aria-label="Save" className="transition-transform active:scale-90">
          <Bookmark className={`h-6 w-6 ${isSaved ? "fill-primary text-primary" : "text-foreground"}`} />
        </button>
      </div>

      {/* Going stats */}
      <div className="px-4 pt-1">
        <p className="text-sm font-semibold text-card-foreground">
          {event.goingCount} going
        </p>
      </div>

      {/* Content */}
      <div className="px-4 pb-3 pt-1 space-y-2">
        <h3 onClick={goToEvent} className="text-sm font-extrabold uppercase tracking-wide text-card-foreground cursor-pointer">
          {event.title}
        </h3>

        {desc && (
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            {desc}
            {(event.description || "").length > 250 && (
              <button onClick={goToEvent} className="ml-1 font-semibold text-primary">
                tap image to read more
              </button>
            )}
          </p>
        )}

        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{event.date} · {event.time}</span>
          {!compactInfo && (
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{event.location}</span>
          )}
        </div>

        {/* Three CTAs: Purpose to Attend · RSVP · Book */}
        <div className="mt-2 grid grid-cols-3 gap-2">
          <button
            onClick={handleInterested}
            disabled={attendState === "interested"}
            className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-bold shadow-sm transition-all active:scale-[0.98] ${
              attendState === "interested"
                ? "bg-accent text-accent-foreground"
                : "bg-primary text-primary-foreground hover:shadow-md"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {attendState === "interested" ? "Interested" : "Attend"}
          </button>
          <button
            onClick={handleRsvp}
            disabled={attendState === "going"}
            className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] font-bold shadow-sm transition-all active:scale-[0.98] ${
              attendState === "going"
                ? "bg-accent text-accent-foreground"
                : "bg-secondary text-secondary-foreground hover:shadow-md"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {attendState === "going" ? "RSVP'd" : "RSVP"}
          </button>
          <button
            onClick={handleBook}
            className="flex items-center justify-center gap-1 rounded-xl bg-destructive py-2.5 text-[11px] font-bold text-destructive-foreground shadow-sm transition-all active:scale-[0.98] hover:shadow-md"
          >
            <Ticket className="h-3.5 w-3.5" />
            Book
          </button>
        </div>
      </div>
    </div>
  );
};

export default FeedEventCard;
