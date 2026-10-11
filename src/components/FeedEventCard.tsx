import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Bookmark, Heart, MessageCircle, Repeat2, AtSign, Send, ThumbsUp, Share2 } from "lucide-react";
import CommentsSheet from "@/components/CommentsSheet";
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

  const isUserPost = !event.title || event.category === "Community";
  return (
    <article className="border-b border-border bg-card pb-3">
      {/* Header */}
      <div className="flex items-center gap-3 px-3 py-2.5">
        <div className="rounded-full bg-gradient-to-tr from-primary to-accent p-[2px]">
          <Avatar className="h-9 w-9 border-2 border-card">
            {event.organizerAvatar && <AvatarImage src={event.organizerAvatar} />}
            <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{organizerInitial}</AvatarFallback>
          </Avatar>
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <p className="truncate text-sm font-semibold text-card-foreground">{event.organizer || "user"}</p>
          <VerifiedBadge className="h-4 w-4 flex-shrink-0" show={!!event.organizerVerified} />
        </div>
      </div>

      {/* Media */}
      {embed ? (
        <div className="relative mx-auto h-[60vh] max-h-[440px] w-full overflow-hidden bg-foreground">
          {embed.kind === "video"
            ? <video src={embed.src} controls playsInline muted loop className="h-full w-full object-contain" />
            : <iframe src={embed.src} title={event.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full border-0" loading="lazy" />}
        </div>
      ) : event.image ? (
        <div className="relative h-[min(56vh,420px)] w-full overflow-hidden bg-muted">
          <img src={event.image} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
          <img src={event.image} alt={event.title} loading="lazy" className="relative h-full w-full object-contain" />
          {event.sound && <PostSound sound={event.sound} />}
        </div>
      ) : null}
      {(embed || !event.image) && event.sound && <div className="relative h-12"><PostSound sound={event.sound} /></div>}

      {/* Instagram action row */}
      <div className="flex items-center gap-4 px-3 pt-2.5">
        <button onClick={handleLike} aria-label="Like" className="active:scale-90">
          <Heart className={`h-6 w-6 ${isLiked ? "fill-destructive text-destructive" : "text-card-foreground"}`} />
        </button>
        <button onClick={() => setShowComments(true)} aria-label="Comment" className="active:scale-90">
          <MessageCircle className="h-6 w-6 text-card-foreground" />
        </button>
        <button onClick={() => { handleRepost(); handleTag(); }} aria-label="Share" className="active:scale-90">
          <Send className={`h-6 w-6 ${isReposted ? "text-primary" : "text-card-foreground"}`} />
        </button>
        <button onClick={handleSave} aria-label="Save" className="ml-auto active:scale-90">
          <Bookmark className={`h-6 w-6 ${isSaved ? "fill-card-foreground text-card-foreground" : "text-card-foreground"}`} />
        </button>
      </div>

      <div className="space-y-1 px-3 pt-2">
        {likeCount > 0 && <p className="text-sm font-semibold text-card-foreground">{likeCount.toLocaleString()} likes</p>}
        {!isUserPost && <p className="text-sm font-bold text-card-foreground">{event.title}</p>}
        {shownDesc && (
          <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-card-foreground">
            <span className="mr-1 font-semibold">{event.organizer || "user"}</span>
            {shownDesc}
            {isLong && (
              <button onClick={() => setExpanded((v) => !v)} className="ml-1 text-muted-foreground">
                {expanded ? "less" : "more"}
              </button>
            )}
          </p>
        )}
        <button onClick={() => setShowComments(true)} className="text-sm text-muted-foreground">
          {comments.length > 0 ? `View all ${comments.length} comments` : "Add a comment..."}
        </button>
      </div>

      {isRealEvent && <CommentsSheet targetId={event.id} open={showComments} onClose={() => setShowComments(false)} />}
    </article>
  );
};

export default FeedEventCard;
