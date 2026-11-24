import { useNavigate } from "react-router-dom";
import { Bookmark, Heart, MessageCircle, Repeat2, Share2, Share, BarChart2, ThumbsUp, Eye } from "lucide-react";
import CommentsSheet from "@/components/CommentsSheet";
import VerifiedBadge from "@/components/VerifiedBadge";
import PostSound, { type PostSoundData } from "@/components/PostSound";
import { toEmbed } from "@/lib/deezer";
import { useState, useMemo, useRef } from "react";
import { MoreHorizontal, Download, UserRound, Search, Link2, EyeOff, Flag } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { bgCss, TEXT_POST_MAX } from "@/lib/textPost";
import RichText from "@/components/RichText";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import { useMyLikes, useToggleLike } from "@/hooks/useLikes";
import { useComments, useAddComment, useMyReposts, useToggleRepost } from "@/hooks/useSocial";
import { useToast } from "@/hooks/use-toast";
import type { Event } from "@/data/events";
import { useStories } from "@/hooks/useStories";
import StoryViewer from "@/components/StoryViewer";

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

const FEST_LABELS: Record<string, string> = {
  Memes: "FestMemes 😂", Viral: "FestMemes 😂", Sports: "FestArena ⚽", Music: "FestBeats 🎵",
  Gaming: "FestArcade 🎮", Anime: "FestArcade 🎮", Movies: "FestCinema 🎬", Entertainment: "FestCinema 🎬",
};
export const festLabel = (category?: string) => FEST_LABELS[category || ""] || "FestRadar ⚡";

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
  const [following, setFollowing] = useState(false);
  const { data: storyGroups = [] } = useStories();
  const storyIdx = storyGroups.findIndex((g) => g.userId === event.ownerId);
  const [storyOpen, setStoryOpen] = useState(false);
  const [slide, setSlide] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const frames = (event.slideshowData?.frames || []).map((f) => f.url).filter(Boolean);
  // Demo engagement: stable "random" base per post (thousands to millions), plus real activity on top.
  const fake = useMemo(() => {
    let h = 0; for (const c of event.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const r = (salt: number) => { const x = Math.sin(h + salt) * 10000; return x - Math.floor(x); };
    const viral = r(7) < 0.07;
    const likes = viral ? 1_200_000 + Math.floor(r(1) * 1_600_000) : 240 + Math.floor(Math.pow(r(1), 2.2) * 38_000);
    return { likes, comments: Math.floor(likes * (0.02 + r(2) * 0.06)), reposts: Math.floor(likes * (0.01 + r(3) * 0.05)), shares: Math.floor(likes * (0.01 + r(4) * 0.04)), views: likes * (8 + Math.floor(r(5) * 30)) };
  }, [event.id]);
  const fmt = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(/\.0$/, "")}M` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K` : String(n);
  const views = fake.views;

  const { data: comments = [] } = useComments(isRealEvent ? event.id : undefined, "event");
  const addComment = useAddComment();

  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");
  const isLiked = !!myLikes?.has(event.id);
  const isReposted = !!myReposts?.has(event.id);
  const countdown = useMemo(() => getCountdown(event.date), [event.date]);
  const isFree = !event.price || event.price === "Free" || event.price === "free";

  const organizerInitial = (event.organizer || "O")[0].toUpperCase();
  const fullDesc = (event.description || "")
    .replace(/\n*\s*Source:\s*\S+\s*$/i, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1")
    .trim();
  const articleLink = event.ticketLink && /^https?:/.test(event.ticketLink) ? event.ticketLink : null;
  const articleHost = articleLink ? (() => { try { return new URL(articleLink).hostname.replace(/^www\./, ""); } catch { return null; } })() : null;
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

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/?event=${event.id}`); toast({ title: "Link copied" }); } catch {}
  };
  const download = async () => {
    const src = event.image;
    try { const k = "ff_downloads"; const l: string[] = JSON.parse(localStorage.getItem(k) || "[]"); if (!l.includes(event.id)) localStorage.setItem(k, JSON.stringify([event.id, ...l].slice(0, 200))); } catch { /* ignore */ }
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
    <article ref={cardRef} className="mb-4 w-full bg-card pb-2">
      {storyOpen && storyIdx >= 0 && <StoryViewer groups={storyGroups} startGroup={storyIdx} onClose={() => setStoryOpen(false)} />}
      {/* Header — X style: avatar, name + badge, @handle, Follow */}
      <div className="flex items-start gap-2.5 px-3 pt-3 pb-2">
        <button aria-label={storyIdx >= 0 ? "View story" : "Open profile"} onClick={() => storyIdx >= 0 ? setStoryOpen(true) : event.ownerId && navigate(`/profile?user=${event.ownerId}`)}>
          <Avatar className={`h-10 w-10 ${storyIdx >= 0 ? "ring-2 ring-accent ring-offset-2 ring-offset-card" : ""}`}>
            {event.organizerAvatar && <AvatarImage src={event.organizerAvatar} />}
            <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">{organizerInitial}</AvatarFallback>
          </Avatar>
        </button>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 truncate text-[15px] font-bold text-card-foreground">{event.organizer || "user"}<VerifiedBadge className="h-4 w-4 flex-shrink-0" show={!!event.organizerVerified} />{event.organizer === "FindFest AI" && <span className="ml-1 shrink-0 rounded-full bg-secondary/15 px-2 py-0.5 text-[11px] font-bold text-secondary">{festLabel(event.category)}</span>}</p>
          <p className="truncate text-[12px] text-muted-foreground">@{(event.organizer || "user").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 18) || "user"}</p>
          {event.sound && <PostSound sound={event.sound} watchRef={cardRef} />}
        </div>
        {user?.id !== event.ownerId && (
          <button onClick={() => { if (requireAuth()) { setFollowing((f) => !f); } }}
            className={`rounded-full px-3.5 py-1 text-[12px] font-bold ${following ? "border border-foreground text-foreground" : "bg-foreground text-card"}`}>
            {following ? "Following" : "Follow"}
          </button>
        )}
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
          <p className="whitespace-pre-line break-words text-[24px] font-bold leading-snug text-white"><RichText text={fullDesc} /></p>
        </div>
      ) : (
        <>
          {shownDesc && (
            <p className="whitespace-pre-line break-words px-3 pb-2.5 text-[14px] leading-relaxed text-card-foreground/90">
              <RichText text={shownDesc} />
              {isLong && (
                <button onClick={() => setExpanded((v) => !v)} className="ml-1 font-semibold text-primary">
                  {expanded ? "See less" : "Read more"}
                </button>
              )}
            </p>
          )}
          {embed ? (
            <div className="relative aspect-video w-full overflow-hidden bg-foreground">
              {embed.kind === "video"
                ? <video src={embed.src} playsInline autoPlay loop className="h-full w-full object-contain" />
                : <iframe src={embed.src} title={event.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full border-0" loading="lazy" />}
            </div>
          ) : frames.length > 1 ? (
            <div className="relative aspect-[16/11.25] w-full overflow-hidden bg-muted">
              <div className="flex h-full snap-x snap-mandatory overflow-x-auto hide-scrollbar" onScroll={(e) => { const el = e.currentTarget; setSlide(Math.round(el.scrollLeft / el.clientWidth)); }}>
                {frames.map((src, n) => (
                  <div key={n} className="relative h-full w-full flex-shrink-0 snap-center overflow-hidden">
                    <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
                    <img src={src} alt={`${event.title} ${n + 1}`} loading="lazy" onClick={() => setZoom(src)} className="relative h-full w-full cursor-zoom-in object-cover" />
                  </div>
                ))}
              </div>
              <span className="absolute right-2 top-2 rounded-full bg-foreground/70 px-2 py-0.5 text-[11px] font-bold text-card">{slide + 1}/{frames.length}</span>
            </div>
          ) : event.image && !event.image.includes("placeholder") ? (
            <div className="relative aspect-[16/11.25] w-full overflow-hidden bg-muted">
              <img src={event.image} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
              <img src={event.image} alt={event.title} loading="lazy" onClick={() => setZoom(event.image)} className="relative h-full w-full cursor-zoom-in object-cover" />
            </div>
          ) : null}
          {articleHost && (
            <a href={articleLink!} target="_blank" rel="noopener noreferrer"
              className="mx-3 mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-[12px] font-semibold text-muted-foreground hover:text-foreground">
              <Link2 className="h-3.5 w-3.5" />Read more · {articleHost}
            </a>
          )}
        </>
      )}

      {/* Action bar — X style */}
      <div className="flex items-center justify-between px-3 pt-2.5 text-[13px] text-card-foreground">
        <button onClick={handleLike} aria-label="Like" className={`flex items-center gap-1 ${isLiked ? "text-primary" : ""}`}>
          <ThumbsUp className={`h-[18px] w-[18px] ${isLiked ? "fill-primary" : ""}`} />{fmt(fake.likes + likeCount)}
        </button>
        <button onClick={() => setShowComments(true)} aria-label="Comment" className="flex items-center gap-1 hover:text-primary">
          <MessageCircle className="h-[18px] w-[18px]" />{fmt(fake.comments + comments.length)}
        </button>
        <span className="flex items-center gap-1" aria-label="Views">
          <Eye className="h-[18px] w-[18px]" />{fmt(views)}
        </span>
        <button onClick={() => { try { const k = "ff_reposts"; const l: string[] = JSON.parse(localStorage.getItem(k) || "[]"); localStorage.setItem(k, JSON.stringify(l.includes(event.id) ? l.filter((x) => x !== event.id) : [event.id, ...l])); } catch { /* ignore */ } handleRepost(); }} aria-label="Repost" className={`flex items-center gap-1 ${isReposted ? "text-primary" : ""}`}>
          <Repeat2 className="h-[18px] w-[18px]" />{fmt(fake.reposts + (isReposted ? 1 : 0))}
        </button>
        <span className="flex items-center gap-3">
          <button onClick={handleSave} aria-label="Save" className={isSaved ? "text-primary" : ""}>
            <Bookmark className={`h-[18px] w-[18px] ${isSaved ? "fill-primary" : ""}`} />
          </button>
          <button onClick={handleTag} aria-label="Share" className="flex items-center gap-1"><Share className="h-[18px] w-[18px]" />{fmt(fake.shares)}</button>
        </span>
      </div>

      {isRealEvent && <CommentsSheet targetId={event.id} open={showComments} onClose={() => setShowComments(false)} />}
      {zoom && (
        <div role="dialog" aria-label="Full photo" onClick={() => setZoom(null)} className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/95 p-3">
          <img src={zoom} alt={event.title} className="max-h-full max-w-full object-contain" />
        </div>
      )}
    </article>
  );
};

export default FeedEventCard;
