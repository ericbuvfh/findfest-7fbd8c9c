import { Menu, Bell, Search, Sparkles, Newspaper, Trophy, Flame as FlameIcon, Star, Clock, Plus } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState, useRef, useMemo } from "react";
import EventCard from "@/components/EventCard";
import FeedEventCard from "@/components/FeedEventCard";
import StoryCircle from "@/components/StoryCircle";
import { useEvents, DbEvent } from "@/hooks/useEvents";
import { useExternalEvents, useSportsEvents, useNewsArticles, ExternalEvent } from "@/hooks/useExternalData";
import { useApprovedScrapedEvents, ScrapedEvent } from "@/hooks/useScrapedEvents";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { stories, categories } from "@/data/events";
import { events as mockEvents, type Event } from "@/data/events";
import logoAsset from "@/assets/findfest-compass.png.asset.json";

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
});

const HomePage = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const { data: dbEvents, isLoading: dbLoading } = useEvents();
  const { data: externalEvents, isLoading: extLoading } = useExternalEvents();
  const { data: sportsEvents, isLoading: sportsLoading } = useSportsEvents();
  const { data: scrapedEvents } = useApprovedScrapedEvents();
  const { data: newsArticles } = useNewsArticles();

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

  const allEvents = useMemo(() => {
    const db = (dbEvents || []).map(dbToCard);
    const ext = (externalEvents || []).map(externalToCard);
    const sports = (sportsEvents || []).map(externalToCard);
    const scraped = (scrapedEvents || []).map(scrapedToCard);
    return [...db, ...scraped, ...ext, ...sports];
  }, [dbEvents, externalEvents, sportsEvents, scrapedEvents]);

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
  const feedPosts = useMemo(() => [...upcomingEvents, ...liveEvents], [upcomingEvents, liveEvents]);

  const [visibleCount, setVisibleCount] = useState(EVENTS_PER_PAGE);
  const loaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) setVisibleCount((p) => p + EVENTS_PER_PAGE); },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [feedPosts.length]);

  const [liveIndex, setLiveIndex] = useState(0);
  const pairCount = 4;
  const totalPairs = Math.ceil(liveEvents.length / pairCount);

  useEffect(() => {
    if (totalPairs <= 1) return;
    const timer = setInterval(() => setLiveIndex((p) => (p + 1) % totalPairs), 4000);
    return () => clearInterval(timer);
  }, [totalPairs]);

  const currentLive = liveEvents.slice(liveIndex * pairCount, liveIndex * pairCount + pairCount);
  const newsStories = newsArticles || [];

  return (
    <div className="min-h-screen bg-card pb-28">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 backdrop-blur-xl">
        <div className="flex items-center justify-between px-4 py-2.5">
          <button onClick={() => navigate("/settings")} aria-label="Menu" className="rounded-full p-2 text-primary transition-colors hover:bg-accent active:scale-95">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <img src={logoAsset.url} alt="FindFest" className="h-7 w-7 rounded-md" />
            <span className="font-display text-2xl text-foreground">
              Find<span className="text-primary">Fest</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => navigate("/explore")} aria-label="Search" className="rounded-full p-1.5 transition-colors hover:bg-muted active:scale-95">
              <Search className="h-5 w-5 text-foreground" />
            </button>
            <button onClick={() => navigate("/fester-ai")} aria-label="AI assistant" className="rounded-full bg-accent p-1.5 text-primary transition-colors active:scale-95">
              <Sparkles className="h-5 w-5 text-primary" />
            </button>
            <button aria-label="Notifications" className="relative rounded-full p-1.5 transition-colors hover:bg-muted active:scale-95" onClick={() => navigate("/notifications")}>
              <Bell className="h-5 w-5 text-foreground" />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive ring-2 ring-background" />
            </button>
            <button onClick={() => navigate("/profile")} className="rounded-full transition-transform active:scale-95">
              <Avatar className="h-8 w-8">
                {profile?.avatar_url && <AvatarImage src={profile.avatar_url} />}
                <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
                  {(profile?.full_name || "U")[0].toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </button>
          </div>
        </div>
      </header>

      <div className="pt-2">
        {/* Categories - filter locally */}
        <div className="mb-3 flex gap-2 overflow-x-auto px-4 hide-scrollbar">
          <button
            onClick={() => setActiveCategory(null)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-[11px] font-medium transition-colors ${!activeCategory ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground"}`}
          >
            All
          </button>
          {categories.slice(0, 10).map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-[11px] font-medium transition-colors ${activeCategory === cat ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground"}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Stories - horizontal scroll with Add Yours */}
        <section className="mb-3 border-b border-border px-4 pb-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Newspaper className="h-3.5 w-3.5 text-primary" />
              <h2 className="font-display text-lg text-foreground">
                {newsStories.length > 0 ? "Trending Now" : "Event Stories"}
              </h2>
            </div>
          </div>
          <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-1">
            {newsStories.length > 0
              ? newsStories.map((article) => (
                  <StoryCircle key={article.id} image={article.image || stories[0].image} name={article.source} onClick={() => window.open(article.url, "_blank")} />
                ))
              : stories.map((s) => <StoryCircle key={s.id} image={s.image} name={s.name} />)
            }
            {/* Add Yours button at end */}
            <button onClick={() => navigate("/post")} className="group flex flex-col items-center gap-1.5">
              <div className="flex h-[60px] w-[60px] items-center justify-center rounded-full border-2 border-dashed border-primary/40 bg-accent transition-colors group-hover:border-primary">
                <Plus className="h-6 w-6 text-muted-foreground group-hover:text-primary" />
              </div>
              <span className="w-16 text-center text-[10px] font-medium text-muted-foreground">Add Yours</span>
            </button>
          </div>
        </section>

        {isLoading && (
          <div className="flex justify-center py-12">
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((i) => (
                <motion.div key={i} animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }} transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.15 }} className="h-2.5 w-2.5 rounded-full bg-primary" />
              ))}
            </div>
          </div>
        )}

        {/* 1. Happening Now */}
        {liveEvents.length > 0 && (
          <section className="mb-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-bold text-foreground">Happening Now</h2>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-destructive" />
                </span>
              </div>
              <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-[10px] font-semibold text-destructive">{liveEvents.length} live</span>
            </div>
            <div className="relative min-h-[260px]">
              <AnimatePresence mode="wait">
                <motion.div key={liveIndex} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.35 }} className="grid grid-cols-2 gap-3">
                  {currentLive.map((event) => <EventCard key={event.id} event={event} compact />)}
                </motion.div>
              </AnimatePresence>
            </div>
            {totalPairs > 1 && (
              <div className="mt-3 flex justify-center gap-1.5">
                {Array.from({ length: totalPairs }).map((_, i) => (
                  <button key={i} onClick={() => setLiveIndex(i)} className={`h-1.5 rounded-full transition-all duration-300 ${i === liveIndex ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/25"}`} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Main scrolling feed — post cards with sections woven in */}
        <section>
          {!isLoading && feedPosts.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">No events yet. Be the first to post one!</p>
          )}

          <div>
            {feedPosts.slice(0, visibleCount).map((event, i) => (
              <div key={event.id}>
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.3 }}>
                  <FeedEventCard event={event} compactInfo />
                </motion.div>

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
