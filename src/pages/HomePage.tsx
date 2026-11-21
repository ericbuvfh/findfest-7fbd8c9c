import { Bell, Search, MessageCircle, Sparkles, Flame as FlameIcon, Star, Plus, House, MonitorPlay, Users, WifiOff } from "lucide-react";
import { useConnectivity } from "@/lib/connectivity";
import TextStories from "@/components/TextStories";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useEffect, useState, useRef, useMemo, type ReactNode } from "react";
import EventCard from "@/components/EventCard";
import FeedEventCard from "@/components/FeedEventCard";
import StoriesBar from "@/components/StoriesBar";
import AutoplayClip from "@/components/AutoplayClip";
import { loadFeed, getCachedFeed, type PipedClip } from "@/lib/piped";
import { useEvents, DbEvent } from "@/hooks/useEvents";
import { useExternalEvents, useSportsEvents, ExternalEvent } from "@/hooks/useExternalData";
import { useApprovedScrapedEvents, ScrapedEvent } from "@/hooks/useScrapedEvents";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { events as mockEvents, type Event } from "@/data/events";
import NetLogo from "@/components/NetLogo";
import FeedSkeleton from "@/components/FeedSkeleton";
import ConnectivityPill from "@/components/ConnectivityPill";
import { useQuery } from "@tanstack/react-query";
import { localDb, type QueuedPost, markPostSeen, getSeenPostIds } from "@/lib/localDb";

const EVENTS_PER_PAGE = 8;

const externalToCard = (e: ExternalEvent): Event => ({
  id: e.id,
  title: e.title,
  image: e.image_url || mockEvents[Math.floor(Math.random() * mockEvents.length)].image,
  date: e.date,
  time: e.time,
  location: e.location,
  description: e.description,
  category: e.category,
  price: e.price,
  rsvpCount: e.going_count,
  goingCount: e.going_count,
  organizer: e.organizer_name,
  isLive: e.is_live,
});

const scrapedToCard = (e: ScrapedEvent): Event => ({
  id: `scraped-${e.id}`,
  title: e.title,
  image: e.image_url || "/placeholder.svg",
  date: e.date || "",
  time: "",
  location: e.location || "",
  description: e.description || "",
  category: "Scraped",
  price: "Free",
  rsvpCount: 0,
  goingCount: 0,
  organizer: "Web",
  isLive: false,
});

const dbToCard = (e: DbEvent): Event & {
  organizerAvatar?: string | null;
  videoFile?: string | null;
  slideshowData?: { frames?: { url: string }[]; duration?: number } | null;
  organizerVerified?: boolean;
  likesCount?: number;
  ownerId?: string;
  ticketLink?: string | null;
  videoUrl?: string | null;
  sound?: any;
  textBg?: string | null;
} => ({
  id: e.id,
  title: e.title,
  image: e.image_url || "/placeholder.svg",
  date: e.date,
  time: e.time,
  location: e.location,
  description: e.description || "",
  category: e.category,
  price: e.price || "Free",
  rsvpCount: (e.going_count ?? 0) + (e.interested_count ?? 0),
  goingCount: e.going_count ?? 0,
  organizer: e.organizer_name || "Organizer",
  organizerAvatar: e.organizer_avatar || null,
  isLive: e.is_live,
  videoFile: e.video_file || null,
  slideshowData: e.slideshow_data || null,
  organizerVerified: !!e.organizer_verified,
  likesCount: e.likes_count ?? 0,
  ownerId: e.user_id,
  ticketLink: e.ticket_link || null,
  videoUrl: e.video_url || null,
  sound: (e.slideshow_data as any)?.sound || null,
  textBg: (e.slideshow_data as any)?.bg || null,
});

const SeenTracker = ({ id, children }: { id: string; children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || id.startsWith("local-")) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(t);
      if (e.intersectionRatio >= 0.6) t = setTimeout(() => { markPostSeen(id); io.disconnect(); }, 1500);
    }, { threshold: [0, 0.6] });
    io.observe(el);
    return () => { clearTimeout(t); io.disconnect(); };
  }, [id]);
  return <div ref={ref}>{children}</div>;
};

const HomePage = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();
  const net = useConnectivity();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const { data: clips = [] } = useQuery<PipedClip[]>({ queryKey: ["home-clips"], queryFn: loadFeed, placeholderData: getCachedFeed, staleTime: 10 * 60_000 });

  const { data: dbEvents, isLoading: dbLoading } = useEvents();
  const { data: externalEvents, isLoading: extLoading } = useExternalEvents();
  const { data: sportsEvents, isLoading: sportsLoading } = useSportsEvents();
  const { data: scrapedEvents } = useApprovedScrapedEvents();

  // Real-time toast when a new event is posted by anyone
  useEffect(() => {
    const channel = supabase
      .channel(`home-new-events-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "events" },
        (payload: any) => {
          const ev = payload?.new;
          if (!ev) return;
          toast({ title: "New event posted!", description: ev.title });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [toast]);

  const isLoading = dbLoading && extLoading && sportsLoading;

  const { data: outbox } = useQuery({
    queryKey: ["outbox"],
    networkMode: "always",
    queryFn: () => localDb.getAll<QueuedPost>("sync_queue"),
  });
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    const urls: Record<string, string> = {};
    (outbox || []).forEach((q) => { if (q.photo) urls[q.id] = URL.createObjectURL(q.photo); });
    setBlobUrls(urls);
    return () => Object.values(urls).forEach(URL.revokeObjectURL);
  }, [outbox]);

  const allEvents = useMemo(() => {
    const pending = (outbox || [])
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((q) => dbToCard({
        id: `local-${q.id}`, user_id: q.user_id, title: "", description: q.description,
        image_url: blobUrls[q.id] || q.image_url || null, video_url: q.video_url ?? null,
        slideshow_data: (q.slideshow_data as DbEvent["slideshow_data"]) ?? null,
        date: "", time: "", location: "", category: "Community", price: "Free",
        is_live: false, is_approved: true, created_at: q.created_at, updated_at: q.created_at,
        organizer_name: `${q.author_name || "You"} · waiting to sync`, organizer_avatar: q.author_avatar ?? undefined,
      }));
    const db = (dbEvents || []).map(dbToCard);
    const ext = (externalEvents || []).map(externalToCard);
    const sports = (sportsEvents || []).map(externalToCard);
    const scraped = (scrapedEvents || []).map(scrapedToCard);
    return [...pending, ...db, ...scraped, ...ext, ...sports];
  }, [outbox, blobUrls, dbEvents, externalEvents, sportsEvents, scrapedEvents]);

  // Apply category filter locally
  const filteredEvents = useMemo(() => {
    if (!activeCategory) return allEvents;
    return allEvents.filter((e) => e.category === activeCategory);
  }, [allEvents, activeCategory]);

  const todayStr = new Date().toISOString().split("T")[0];
  const isToday = (dateStr: string) => {
    if (!dateStr) return false;
    const lower = dateStr.toLowerCase();
    if (lower === "today") return true;
    try {
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) return parsed.toISOString().split("T")[0] === todayStr;
    } catch {}
    return false;
  };

  const liveEvents = filteredEvents.filter((e) => isToday(e.date));
  const upcomingEvents = filteredEvents.filter((e) => !isToday(e.date));
  const userCategories = profile?.favorite_categories || [];

  const featuredEvents = useMemo(() => filteredEvents.slice(0, 3), [filteredEvents]);
  const trendingEvents = useMemo(
    () => [...filteredEvents].sort((a, b) => (b.goingCount + b.rsvpCount) - (a.goingCount + a.rsvpCount)).slice(0, 6),
    [filteredEvents]
  );
  const madeForYou = useMemo(() => {
    if (userCategories.length > 0) {
      const preferred = filteredEvents.filter((e) => userCategories.includes(e.category));
      const other = filteredEvents.filter((e) => !userCategories.includes(e.category));
      return [...preferred, ...other].slice(0, 6);
    }
    return [...filteredEvents].sort((a, b) => b.goingCount - a.goingCount).slice(0, 6);
  }, [filteredEvents, userCategories]);

  // The main feed: every event as a post card, upcoming first.
  // Posts seen in earlier visits are hidden; the list is snapshotted on open so nothing vanishes mid-scroll.
  const [seenIds, setSeenIds] = useState<Set<string> | null>(null);
  useEffect(() => { getSeenPostIds().then(setSeenIds); }, []);
  const allPosts = useMemo(() => {
    const realPhoto = (u?: string) => !!u && !/placeholder|favicon|\.ico($|\?)|\.svg($|\?)|logo|og-home/i.test(u);
    const list = [...upcomingEvents, ...liveEvents].filter((e) => e.organizer !== "FindFest AI" || realPhoto(e.image));
    // Weave categories so the feed mixes memes, news, sports, music, cinema/anime.
    const group = (c: string) => /mem|viral/i.test(c) ? "memes" : /sport/i.test(c) ? "sports" : /music/i.test(c) ? "music" : /anime|gaming|movie|entertain/i.test(c) ? "screen" : "news";
    const weights: Record<string, number> = { memes: 5, news: 4, sports: 3, music: 3, screen: 3 };
    const buckets: Record<string, typeof list> = {};
    list.forEach((e) => { (buckets[group(e.category || "")] ||= []).push(e); });
    const out: typeof list = []; let last = "";
    while (out.length < list.length) {
      const keys = Object.keys(buckets).filter((k) => buckets[k].length);
      const pick = keys.filter((k) => k !== last).sort((a, b) => buckets[b].length * (weights[b] || 1) - buckets[a].length * (weights[a] || 1))[0] || keys[0];
      out.push(buckets[pick].shift()!); last = pick;
    }
    return out;
  }, [upcomingEvents, liveEvents]);
  const freshPosts = useMemo(() => allPosts.filter((e) => !seenIds?.has(e.id)), [allPosts, seenIds]);
  const caughtUp = !!seenIds && allPosts.length > 0 && freshPosts.length === 0;
  const feedPosts = caughtUp ? allPosts : freshPosts;

  const [visibleCount, setVisibleCount] = useState(EVENTS_PER_PAGE);
  const [feedTab, setFeedTab] = useState("Popular");
  const loaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) setVisibleCount((p) => p + EVENTS_PER_PAGE); },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [feedPosts.length]);


  return (
    <div className="min-h-screen bg-background pb-28 lg:pb-8 lg:pt-4">
      {/* Header — Facebook style */}
      <header className="sticky top-0 z-40 border-b border-border bg-card lg:hidden">
        <div className="flex items-center justify-between px-3 pt-2">
          <div className="flex items-center gap-2">
            <NetLogo size="text-lg" mark="h-5 w-5" />
            <ConnectivityPill />
          </div>
          <div className="flex items-center gap-2">
            {[
              { Icon: Plus, label: "Create", to: "/post" },
              { Icon: Search, label: "Search", to: "/explore" },
              { Icon: MessageCircle, label: "Messages", to: "/inbox", badge: true },
            ].map(({ Icon, label, to, badge }) => (
              <button key={label} onClick={() => navigate(to)} aria-label={label} className="relative flex h-9 w-9 items-center justify-center rounded-full bg-muted active:scale-95">
                <Icon className="h-5 w-5 text-foreground" strokeWidth={2.2} />
                {badge && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-destructive ring-2 ring-card" />}
              </button>
            ))}
          </div>
        </div>
        <div className="h-2" />
      </header>

      {net.status === "offline" && (
        <div className="flex items-center justify-center gap-2 bg-foreground px-3 py-1.5 text-[12px] font-medium text-background">
          <WifiOff className="h-3.5 w-3.5" /> You're offline — showing saved posts and stories
        </div>
      )}

      <div className="pt-2">
        {/* Sliding feed menu — top */}
        <div className="hide-scrollbar mx-3 mb-3 flex gap-2 overflow-x-auto">
          {["Popular", "For You", "Memes 😂", "Following", "#tech", "#music", "#sports", "#gaming"].map((label, n) => (
            <button
              key={label}
              onClick={() => { if (label.startsWith("#")) navigate(`/explore?q=${encodeURIComponent(label)}`); else { setFeedTab(label); setActiveCategory(label.startsWith("Memes") ? "Memes" : null); } }}
              className={`shrink-0 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                feedTab === label || (!feedTab && n === 0) ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {/* Quick composer */}
        <div className="mx-3 mb-3 rounded-full bg-muted px-3 py-2">
          <div className="flex items-center gap-2.5">
            <Avatar className="h-8 w-8">
              {profile?.avatar_url && <AvatarImage src={profile.avatar_url} />}
              <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">{(profile?.full_name || "U")[0].toUpperCase()}</AvatarFallback>
            </Avatar>
            <button onClick={() => navigate("/post")} className="flex-1 text-left text-[14px] text-muted-foreground">Write something…</button>
            <button onClick={() => navigate("/post")} className="rounded-full bg-primary px-4 py-1.5 text-[13px] font-bold text-primary-foreground">Post</button>
          </div>
        </div>
        {isLoading ? <FeedSkeleton /> : (
          <>

          </>
        )}

        {/* Main scrolling feed — post cards with sections woven in */}
        <section>
          {!isLoading && feedPosts.length === 0 && (
            <div className="mx-3 rounded-2xl bg-card px-4 py-8 text-center">
              <p className="text-[15px] font-semibold text-foreground">Nothing here yet</p>
              <p className="mt-1 text-[13px] text-muted-foreground">Be the first to share a moment — a photo, a story or something happening near you.</p>
              <button onClick={() => navigate("/post")} className="mt-3 rounded-full bg-primary px-5 py-2 text-[13px] font-semibold text-primary-foreground">Share a moment</button>
            </div>
          )}

          {caughtUp && (
            <div className="mx-3 mb-3 rounded-2xl bg-primary/10 px-4 py-3 text-center text-[13px] font-semibold text-primary">
              You're all caught up ✨ Showing earlier moments.
              <button onClick={() => { localDb.clear("seen_posts").then(() => setSeenIds(new Set())); }} className="ml-2 underline">Reset</button>
            </div>
          )}
          <div>
            {feedPosts.slice(0, visibleCount).map((event, i) => (
              <div key={event.id}>
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.3 }}>
                  <SeenTracker id={event.id}><FeedEventCard event={event} compactInfo /></SeenTracker>
                </motion.div>

                {i === 2 && (
                  <section className="my-4 border-y border-primary/40 bg-gradient-to-b from-primary/15 to-transparent py-3">
                    <p className="mb-1 px-4 text-[11px] font-bold uppercase tracking-widest text-primary">Stories</p>
                    <StoriesBar />
                    <TextStories />
                  </section>
                )}

                {i === 24 && (
                  <div className="mx-3 my-5 rounded-2xl bg-primary/10 px-4 py-5 text-center">
                    <p className="text-[16px] font-bold text-foreground">You've explored 25 moments! ✨</p>
                    <p className="mt-1 text-[13px] text-muted-foreground">Keep scrolling or pull fresh moments from around the world.</p>
                    <button onClick={() => { getSeenPostIds().then(setSeenIds); setVisibleCount(EVENTS_PER_PAGE); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="mt-3 rounded-full bg-primary px-5 py-2 text-[13px] font-bold text-primary-foreground">Get New Photos</button>
                  </div>
                )}

                {i % 4 === 1 && clips[Math.floor(i / 4)] && <AutoplayClip clip={clips[Math.floor(i / 4)]} />}

                {/* After 10 posts → Made For You */}
                {i === 9 && madeForYou.length > 0 && (
                  <section className="my-5 border-y border-border bg-background px-4 py-4">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Star className="h-4 w-4 text-primary" />
                        <h2 className="font-display text-sm font-bold text-foreground">Made For You</h2>
                      </div>
                      <button onClick={() => navigate("/explore")} className="text-[11px] font-medium text-primary">See all</button>
                    </div>
                    <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1">
                      {madeForYou.map((e) => (
                        <div key={e.id} className="w-44 flex-shrink-0">
                          <EventCard event={e} compact />
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 7 posts later → Trending as small rectangular cards across */}
                {i === 16 && trendingEvents.length > 0 && (
                  <section className="my-5 border-y border-border bg-background px-4 py-4">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <FlameIcon className="h-4 w-4 text-destructive" />
                        <h2 className="font-display text-sm font-bold text-foreground">Trending</h2>
                      </div>
                      <button onClick={() => navigate("/explore")} className="text-[11px] font-medium text-primary">See all</button>
                    </div>
                    <div className="flex gap-2.5 overflow-x-auto hide-scrollbar pb-1">
                      {trendingEvents.map((e, n) => (
                        <button
                          key={e.id}
                          onClick={() => navigate(`/event/${e.id}`)}
                          className="relative h-24 w-40 flex-shrink-0 overflow-hidden rounded-xl text-left shadow-sm ring-1 ring-border/30 active:scale-[0.98]"
                        >
                          <img src={e.image} alt={e.title} loading="lazy" className="h-full w-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                          <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">{n + 1}</span>
                          <div className="absolute bottom-1.5 left-2 right-2">
                            <p className="line-clamp-2 text-[10px] font-bold uppercase leading-tight text-white">{e.title}</p>
                            <p className="text-[9px] text-white/80">{e.goingCount} going</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* 5 posts later → Featured */}
                {i === 21 && featuredEvents.length > 0 && (
                  <section className="my-5 border-y border-border bg-background px-4 py-4">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-primary" />
                        <h2 className="font-display text-sm font-bold text-foreground">Featured Events</h2>
                      </div>
                      <button onClick={() => navigate("/explore")} className="text-[11px] font-medium text-primary">See all</button>
                    </div>
                    <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1">
                      {featuredEvents.map((e, n) => (
                        <div key={e.id} className="w-64 flex-shrink-0" onClick={() => navigate(`/event/${e.id}`)}>
                          <div className="group relative cursor-pointer overflow-hidden rounded-2xl shadow-md">
                            <img src={e.image} alt={e.title} className="h-40 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                            <span className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-base font-extrabold text-primary-foreground shadow-lg ring-2 ring-white/40">
                              {n + 1}
                            </span>
                            <div className="absolute bottom-0 left-0 right-0 p-3">
                              <h3 className="font-display text-base font-extrabold leading-snug text-white drop-shadow-md line-clamp-2">{e.title}</h3>
                              <p className="mt-1 text-[11px] font-medium text-white/85 drop-shadow">{e.date}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            ))}
          </div>

          {feedPosts.length > visibleCount && (
            <div ref={loaderRef} className="flex justify-center py-8">
              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <motion.div key={i} animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }} transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.15 }} className="h-2 w-2 rounded-full bg-primary" />
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default HomePage;
