import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Bookmark, Heart, MessageCircle, Repeat2, AtSign, Send } from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";
import PostSound, { type PostSoundData } from "@/components/PostSound";
import { toEmbed } from "@/lib/deezer";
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
    videoUrl?: string | null;
    sound?: PostSoundData | null;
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
  const embed = toEmbed(event.videoUrl);
  const likeCount = (event.likesCount ?? 0) + (isLiked && !myLikes?.has(event.id) ? 1 : 0);

  return (
    <article className="border-b border-border bg-card py-1">
      {/* Organizer header */}
      <div className="flex items-center gap-3 px-3 pt-3 pb-2">
        <div className="rounded-full bg-gradient-to-tr from-primary to-accent p-[2px]">
          <Avatar className="h-10 w-10 border-2 border-card">
            {event.organizerAvatar && <AvatarImage src={event.organizerAvatar} />}
            <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{organizerInitial}</AvatarFallback>
          </Avatar>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <p className="truncate text-[15px] font-bold text-card-foreground">{event.organizer || "Organizer"}</p>
            <VerifiedBadge className="h-4 w-4 flex-shrink-0" show={!!event.organizerVerified} />
          </div>
          <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            <span className="rounded-full bg-primary/10 px-2 py-px font-semibold text-primary">{event.category}</span>
            {countdown && <span>· {countdown}</span>}
            {event.location && <span className="truncate">· {event.location}</span>}
          </p>
        </div>
        {event.isLive ? (
          <span className="flex items-center gap-1 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold uppercase text-destructive-foreground">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-destructive-foreground" />Live
          </span>
        ) : (
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${isFree ? "bg-accent text-accent-foreground" : "bg-secondary text-secondary-foreground"}`}>
            {isFree ? "FREE" : event.price}
          </span>
        )}
      </div>

      {/* Caption */}
      <div className="space-y-1.5 px-3 pb-2.5">
        <h3 className="font-body text-[17px] font-extrabold uppercase leading-snug tracking-tight text-card-foreground">{event.title}</h3>
        {shownDesc && (
          <p className="whitespace-pre-line break-words font-body text-[15px] leading-[1.55] text-card-foreground">
            {shownDesc}
            {isLong && (
              <button onClick={() => setExpanded((v) => !v)} className="ml-1 font-semibold text-primary">
                {expanded ? "see less" : "see more"}
              </button>
            )}
          </p>
        )}
        {(event.date || event.time || event.goingCount > 0) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
            {(event.date || event.time) && (
              <span className="flex items-center gap-1"><Calendar className="h-4 w-4" />{event.date}{event.date && event.time ? " · " : ""}{event.time}</span>
            )}
            {event.goingCount > 0 && <span className="font-semibold text-foreground">{event.goingCount} going</span>}
          </div>
        )}
      </div>

      {/* Media — shorter frame, whole photo/video always visible */}
      {embed ? (
        <div className="relative mx-auto h-[60vh] max-h-[440px] w-full overflow-hidden bg-foreground">
          {embed.kind === "video"
            ? <video src={embed.src} controls playsInline muted loop className="h-full w-full object-contain" />
            : <iframe src={embed.src} title={event.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full border-0" loading="lazy" />}
        </div>
      ) : (
        <div className="relative h-[min(56vh,420px)] w-full overflow-hidden bg-muted">
          {event.image && (
            <>
              <img src={event.image} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
              <img src={event.image} alt={event.title} loading="lazy" className="relative h-full w-full object-contain" />
            </>
          )}
          {event.sound && <PostSound sound={event.sound} />}
        </div>
      )}
      {embed && event.sound && <div className="relative h-10"><PostSound sound={event.sound} /></div>}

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
