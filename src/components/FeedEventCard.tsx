import { useNavigate } from "react-router-dom";
import { MapPin, Calendar, Bookmark, Heart, MessageCircle, Repeat2, AtSign, Send, ThumbsUp, Share2 } from "lucide-react";
import CommentsSheet from "@/components/CommentsSheet";
import VerifiedBadge from "@/components/VerifiedBadge";
import PostSound, { type PostSoundData } from "@/components/PostSound";
import { toEmbed } from "@/lib/deezer";
import { useState, useMemo, useRef } from "react";
import { MoreHorizontal, Download, UserRound, Search, Link2, EyeOff, Flag } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { bgCss, TEXT_POST_MAX } from "@/lib/textPost";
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
    textBg?: string | null;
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
  const [hidden, setHidden] = useState(false);
  const cardRef = useRef<HTMLElement>(null);

  const { data: comments = [] } = useComments(showComments && isRealEvent ? event.id : undefined, "event");
  const addComment = useAddComment();

  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");
  const isLiked = !!myLikes?.has(event.id);
  const isReposted = !!myReposts?.has(event.id);
  const countdown = useMemo(() => getCountdown(event.date), [event.date]);
  const isFree = !event.price || event.price === "Free" || event.price === "free";

  const organizerInitial = (event.organizer || "O")[0].toUpperCase();
  const fullDesc = event.description || "";
  const isLong = fullDesc.length > 1000;
  const shownDesc = expanded || !isLong ? fullDesc : fullDesc.slice(0, 1000).trimEnd() + "…";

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

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/?event=${event.id}`); toast({ title: "Link copied" }); } catch {}
  };
  const download = async () => {
    const src = event.image;
    if (!src || src.includes("placeholder")) { toast({ title: "Nothing to download", description: "This post has no photo." }); return; }
    try {
      const blob = await (await fetch(src)).blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `findfest-${event.id}.jpg`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch { window.open(src, "_blank"); }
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
  const textBg = bgCss(event.textBg);
  const isTextPost = !!textBg && !embed && (!event.image || event.image.includes("placeholder")) && fullDesc.length <= TEXT_POST_MAX;
  if (hidden) return null;

  return (
    <article ref={cardRef} className="mb-2 w-full bg-card pb-1 shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <button onClick={() => event.ownerId && navigate(`/profile?user=${event.ownerId}`)}>
          <Avatar className="h-10 w-10">
            {event.organizerAvatar && <AvatarImage src={event.organizerAvatar} />}
            <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{organizerInitial}</AvatarFallback>
          </Avatar>
        </button>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-[15px] font-semibold text-card-foreground">{event.organizer || "user"}<VerifiedBadge className="h-4 w-4 flex-shrink-0" show={!!event.organizerVerified} /></p>
          {event.sound ? <PostSound sound={event.sound} watchRef={cardRef} /> : <p className="text-[12px] text-muted-foreground">Public</p>}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="More options" className="rounded-full p-1.5 text-muted-foreground hover:bg-muted">
            <MoreHorizontal className="h-5 w-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onClick={handleTag}><Share2 className="mr-2 h-4 w-4" />Share</DropdownMenuItem>
            <DropdownMenuItem onClick={download}><Download className="mr-2 h-4 w-4" />Download</DropdownMenuItem>
            <DropdownMenuItem onClick={() => event.ownerId ? navigate(`/profile?user=${event.ownerId}`) : navigate("/profile")}><UserRound className="mr-2 h-4 w-4" />Go to profile</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate(`/explore?q=${encodeURIComponent((fullDesc || event.title).split(/\s+/).slice(0, 2).join(" "))}`)}><Search className="mr-2 h-4 w-4" />Find related</DropdownMenuItem>
            <DropdownMenuItem onClick={copyLink}><Link2 className="mr-2 h-4 w-4" />Copy link</DropdownMenuItem>
            <DropdownMenuItem onClick={handleSave}><Bookmark className="mr-2 h-4 w-4" />{isSaved ? "Unsave post" : "Save post"}</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setHidden(true)}><EyeOff className="mr-2 h-4 w-4" />Hide post</DropdownMenuItem>
            <DropdownMenuItem onClick={() => toast({ title: "Thanks for reporting", description: "We'll review this post." })}><Flag className="mr-2 h-4 w-4" />Report</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {isTextPost ? (
        <div className="flex min-h-[260px] w-full items-center justify-center px-6 py-10 text-center" style={{ background: textBg! }}>
          <p className="whitespace-pre-line break-words text-[24px] font-bold leading-snug text-white">{fullDesc}</p>
        </div>
      ) : (
        <>
          {shownDesc && (
            <p className="whitespace-pre-line break-words px-3 pb-2.5 text-[16px] leading-[1.5] text-card-foreground">
              {shownDesc}
              {isLong && (
                <button onClick={() => setExpanded((v) => !v)} className="ml-1 font-semibold text-muted-foreground">
                  {expanded ? "See less" : "See more"}
                </button>
              )}
            </p>
          )}
          {embed ? (
            <div className="relative aspect-[4/3] max-h-[460px] w-full overflow-hidden bg-foreground">
              {embed.kind === "video"
                ? <video src={embed.src} controls playsInline muted loop className="h-full w-full object-contain" />
                : <iframe src={embed.src} title={event.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full border-0" loading="lazy" />}
            </div>
          ) : event.image && !event.image.includes("placeholder") ? (
            <div className="relative aspect-[4/3] max-h-[460px] w-full overflow-hidden bg-muted">
              <img src={event.image} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
              <img src={event.image} alt={event.title} loading="lazy" className="absolute inset-0 h-full w-full object-contain" />
            </div>
          ) : null}
        </>
      )}

      <div className="flex items-center justify-between px-3 pt-2.5 text-[13px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          {likeCount > 0 && (
            <>
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-primary"><ThumbsUp className="h-2.5 w-2.5 fill-primary-foreground text-primary-foreground" /></span>
              {likeCount.toLocaleString()}
            </>
          )}
        </span>
        <button onClick={() => setShowComments(true)}>{comments.length > 0 ? `${comments.length} comments` : ""}</button>
      </div>

      <div className="mx-3 mt-2 grid grid-cols-3 border-t border-border py-0.5">
        {[
          { label: "Like", Icon: ThumbsUp, on: isLiked, act: handleLike },
          { label: "Comment", Icon: MessageCircle, on: false, act: () => setShowComments(true) },
          { label: "Repost", Icon: Repeat2, on: isReposted, act: handleRepost },
        ].map(({ label, Icon, on, act }) => (
          <button key={label} onClick={act} aria-label={label}
            className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-[14px] font-semibold active:bg-muted ${on ? "text-primary" : "text-muted-foreground"}`}>
            <Icon className={`h-[19px] w-[19px] ${on && label === "Like" ? "fill-primary" : ""}`} />{label}
          </button>
        ))}
      </div>

      {isRealEvent && <CommentsSheet targetId={event.id} open={showComments} onClose={() => setShowComments(false)} />}
    </article>
  );
};

export default FeedEventCard;
