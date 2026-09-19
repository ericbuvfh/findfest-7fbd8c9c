import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Bookmark, Heart, MessageCircle, Repeat2, AtSign, Send } from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";
import EventMedia from "@/components/EventMedia";
import { useState, useMemo } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import { useMyLikes, useToggleLike } from "@/hooks/useLikes";
import { useComments, useAddComment, useMyReposts, useToggleRepost } from "@/hooks/useSocial";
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
  /** When true (home feed), use the tighter layout. */
  compactInfo?: boolean;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const getCountdown = (dateStr: string): string | null => {
  try {
    if (!dateStr || dateStr.toLowerCase() === "today") return "Today";
    if (dateStr.toLowerCase() === "tomorrow") return "1d";
    const target = new Date(dateStr);
    if (isNaN(target.getTime())) return null;
    const diff = target.getTime() - Date.now();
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

  const isRealEvent = UUID_RE.test(event.id);

  const { data: myLikes } = useMyLikes();
  const toggleLike = useToggleLike();
  const { data: myReposts } = useMyReposts();
  const toggleRepost = useToggleRepost();

  const [showComments, setShowComments] = useState(false);
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(false);

  const { data: comments = [] } = useComments(showComments && isRealEvent ? event.id : undefined, "event");
  const addComment = useAddComment();

  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");
  const isLiked = !!myLikes?.has(event.id);
  const isReposted = !!myReposts?.has(event.id);
  const countdown = useMemo(() => getCountdown(event.date), [event.date]);
  const isFree = !event.price || event.price === "Free" || event.price === "free";

  const organizerInitial = (event.organizer || "O")[0].toUpperCase();
  const fullDesc = event.description || "";
  const isLong = fullDesc.length > 250;
  const shownDesc = expanded || !isLong ? fullDesc : fullDesc.slice(0, 250).trimEnd() + "…";

  const requireAuth = () => {
    if (!user) { navigate("/auth"); return false; }
    return true;
  };
  const requireReal = () => {
    if (!isRealEvent) {
      toast({ title: "Not available", description: "This event comes from an outside source." });
      return false;
    }
    return true;
  };

  const handleLike = () => {
    if (!requireAuth() || !requireReal()) return;
    toggleLike.mutate(event.id);
  };

  const handleRepost = () => {
    if (!requireAuth() || !requireReal()) return;
    toggleRepost.mutate({ targetId: event.id, targetKind: "event" });
  };

  const handleSave = () => {
    if (!requireAuth()) return;
    toggleFav.mutate({ eventId: event.id, type: "saved" });
  };

  const handleTag = async () => {
    const url = `${window.location.origin}/?event=${event.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: event.title, text: `Tagging you in ${event.title} on FindFest!`, url }); return; } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied", description: "Paste it to tag your friends." });
    } catch {}
  };

  const submitComment = () => {
    if (!requireAuth() || !requireReal()) return;
    const content = draft.trim();
    if (!content) return;
    addComment.mutate(
      { targetId: event.id, targetKind: "event", content },
      { onSuccess: () => setDraft("") }
    );
  };

  const homeCompact = compactInfo;
  const likeCount = (event.likesCount ?? 0) + (isLiked && !myLikes?.has(event.id) ? 1 : 0);

  return (
    <article className="border-b border-border bg-card py-1">
      {/* Organizer header */}
      <div className={`flex items-center gap-2.5 ${homeCompact ? "px-3 py-2" : "px-4 py-3"}`}>
        <Avatar className={`border-2 border-card shadow-sm ${homeCompact ? "h-9 w-9" : "h-10 w-10"}`}>
          {event.organizerAvatar && <AvatarImage src={event.organizerAvatar} />}
          <AvatarFallback className="bg-primary/10 text-[11px] font-bold text-primary">
            {organizerInitial}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <p className="truncate text-sm font-bold text-card-foreground">{event.organizer || "Organizer"}</p>
            <VerifiedBadge className="h-3.5 w-3.5 flex-shrink-0" show={!!event.organizerVerified} />
          </div>
          <p className="text-xs text-muted-foreground">
            {event.category}
            {countdown ? ` · ${countdown}` : ""}
          </p>
        </div>
        {event.isLive && (
          <span className="flex items-center gap-1 rounded-full bg-destructive px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-destructive-foreground">
            <span className="h-1 w-1 animate-pulse rounded-full bg-destructive-foreground" />
            Live
          </span>
        )}
      </div>

      {/* Post text above the image */}
      <div className={`${homeCompact ? "px-3 pb-1.5" : "px-4 pb-2.5"} space-y-1`}>
        <h3 className="font-body text-base font-extrabold uppercase leading-snug text-card-foreground">
          {event.title}
        </h3>
        {shownDesc && (
          <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/80">
            {shownDesc}
            {isLong && (
              <button
                onClick={() => setExpanded((v) => !v)}
                className="ml-1 font-semibold text-primary"
              >
                {expanded ? "see less" : "see more"}
              </button>
            )}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {(event.date || event.time) && (
            <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{event.date}{event.date && event.time ? " · " : ""}{event.time}</span>
          )}
          {event.location && (
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{event.location}</span>
          )}
          <span className="font-semibold text-foreground">{event.goingCount} going</span>
        </div>
      </div>

      {/* Poster image — stays in the feed, no navigation */}
      <div className="relative">
        <EventMedia imageUrl={event.image} title={event.title} aspectClass="aspect-[4/5]" className="sm:rounded-xl" />
        <span className={`absolute ${homeCompact ? "bottom-2 right-2 px-2 py-0.5 text-[10px]" : "bottom-3 right-3 px-3 py-1.5 text-xs"} rounded-lg font-bold shadow-lg backdrop-blur-sm ${isFree ? "bg-accent text-accent-foreground" : "bg-destructive text-destructive-foreground"}`}>
          {isFree ? "FREE" : event.price}
        </span>
      </div>

      {/* Social actions */}
      <div className={`flex items-center justify-between ${homeCompact ? "px-3 py-2" : "px-3 py-2.5"}`}>
        <button
          onClick={handleLike}
          aria-label="Like"
          className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted active:scale-95"
        >
          <Heart className={`h-5 w-5 ${isLiked ? "fill-destructive text-destructive" : ""}`} />
          {likeCount > 0 && <span>{likeCount}</span>}
        </button>
        <button
          onClick={() => setShowComments((v) => !v)}
          aria-label="Comment"
          className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted active:scale-95"
        >
          <MessageCircle className="h-5 w-5" />
          {comments.length > 0 && <span>{comments.length}</span>}
        </button>
        <button
          onClick={handleRepost}
          aria-label="Repost"
          className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold transition-colors hover:bg-muted active:scale-95 ${isReposted ? "text-accent-foreground" : "text-muted-foreground"}`}
        >
          <Repeat2 className={`h-5 w-5 ${isReposted ? "text-primary" : ""}`} />
        </button>
        <button
          onClick={handleSave}
          aria-label="Save"
          className="rounded-full px-2 py-1 text-muted-foreground transition-colors hover:bg-muted active:scale-95"
        >
          <Bookmark className={`h-5 w-5 ${isSaved ? "fill-primary text-primary" : ""}`} />
        </button>
        <button
          onClick={handleTag}
          aria-label="Tag"
          className="rounded-full px-2 py-1 text-muted-foreground transition-colors hover:bg-muted active:scale-95"
        >
          <AtSign className="h-5 w-5" />
        </button>
      </div>

      {/* Inline comments */}
      {showComments && (
        <div className={`${homeCompact ? "px-3 pb-2.5" : "px-4 pb-3"} space-y-2 border-t border-border/40 pt-2`}>
          <div className="flex items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") submitComment(); }}
              placeholder="Write a comment…"
              className="flex-1 rounded-full bg-muted px-3 py-1.5 text-[11px] text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button onClick={submitComment} aria-label="Send comment" className="rounded-full bg-primary p-1.5 text-primary-foreground active:scale-95">
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
          {comments.length === 0 && (
            <p className="text-[10px] text-muted-foreground">No comments yet — be the first.</p>
          )}
          {comments.slice(0, 10).map((c: any) => (
            <p key={c.id} className="text-[11px] leading-snug text-foreground">
              <span className="font-semibold">Guest</span>{" "}
              <span className="text-muted-foreground">{c.content}</span>
            </p>
          ))}
        </div>
      )}
    </article>
  );
};

export default FeedEventCard;
