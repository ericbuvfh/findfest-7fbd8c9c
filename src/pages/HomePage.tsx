import { Menu, Bell, Search, Sparkles, Newspaper, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState, useRef, useMemo } from "react";
import EventCard from "@/components/EventCard";
import StoryCircle from "@/components/StoryCircle";
import { useEvents, DbEvent } from "@/hooks/useEvents";
import { useExternalEvents, useSportsEvents, useNewsArticles, ExternalEvent } from "@/hooks/useExternalData";
import { stories, categories } from "@/data/events";
import { events as mockEvents, type Event } from "@/data/events";
import logo from "@/assets/findfest-logo.png";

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

const dbToCard = (e: DbEvent): Event => ({
  id: e.id,
  title: e.title,
  image: e.image_url || mockEvents[0].image,
  date: e.date,
  time: e.time,
  location: e.location,
  description: e.description || "",
  category: e.category,
  price: e.price || "Free",
  rsvpCount: (e.going_count ?? 0) + (e.interested_count ?? 0),
  goingCount: e.going_count ?? 0,
  organizer: e.organizer_name || "Organizer",
  isLive: e.is_live,
});

const HomePage = () => {
  const navigate = useNavigate();

  // Data sources
  const { data: dbEvents, isLoading: dbLoading } = useEvents();
  const { data: externalEvents, isLoading: extLoading } = useExternalEvents();
  const { data: sportsEvents, isLoading: sportsLoading } = useSportsEvents();
  const { data: newsArticles } = useNewsArticles();

  const isLoading = dbLoading && extLoading && sportsLoading;

  // Merge all events
  const allEvents = useMemo(() => {
    const db = (dbEvents || []).map(dbToCard);
    const ext = (externalEvents || []).map(externalToCard);
    const sports = (sportsEvents || []).map(externalToCard);
    const merged = [...db, ...ext, ...sports];
    return merged.length > 0 ? merged : mockEvents;
  }, [dbEvents, externalEvents, sportsEvents]);

  const liveEvents = allEvents.filter((e) => e.isLive);
  const upcomingEvents = allEvents.filter((e) => !e.isLive);

  // Infinite scroll
  const [visibleCount, setVisibleCount] = useState(EVENTS_PER_PAGE);
  const loaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setVisibleCount((p) => p + EVENTS_PER_PAGE);
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, []);

  // Cycle for infinite scroll
  const getVisibleUpcoming = () => {
    if (upcomingEvents.length === 0) return [];
    const result: Event[] = [];
    for (let i = 0; i < visibleCount; i++) {
      const src = upcomingEvents[i % upcomingEvents.length];
      result.push({ ...src, id: `${src.id}-${Math.floor(i / upcomingEvents.length)}` });
    }
    return result;
  };

  // Live events auto-cycle
  const [liveIndex, setLiveIndex] = useState(0);
  const pairCount = 2;
  const totalPairs = Math.ceil(liveEvents.length / pairCount);

  useEffect(() => {
    if (totalPairs <= 1) return;
    const timer = setInterval(() => setLiveIndex((p) => (p + 1) % totalPairs), 4000);
    return () => clearInterval(timer);
  }, [totalPairs]);

  const currentLive = liveEvents.slice(liveIndex * pairCount, liveIndex * pairCount + pairCount);
  const visibleUpcoming = getVisibleUpcoming();
  const featured = allEvents[0];
  const newsStories = newsArticles || [];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="flex items-center justify-between px-4 py-3">
          <button className="rounded-lg p-1.5 transition-colors hover:bg-muted active:scale-95">
            <Menu className="h-5 w-5 text-foreground" />
          </button>
          <div className="flex items-center gap-2">
            <img src={logo} alt="FindFest" className="h-7 w-7" />
            <span className="font-display text-lg font-extrabold tracking-tight text-foreground">
              Find<span className="text-gradient-warm">Fest</span>
            </span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => navigate("/explore")} className="rounded-lg p-1.5 transition-colors hover:bg-muted active:scale-95">
              <Search className="h-5 w-5 text-foreground" />
            </button>
            <button className="relative rounded-lg p-1.5 transition-colors hover:bg-muted active:scale-95" onClick={() => navigate("/notifications")}>
              <Bell className="h-5 w-5 text-foreground" />
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive ring-2 ring-background" />
            </button>
          </div>
        </div>
      </header>

      <div className="px-4 pt-4">
        {/* Categories */}
        <div className="mb-5 flex gap-2 overflow-x-auto hide-scrollbar">
          {categories.slice(0, 10).map((cat) => (
            <button key={cat} onClick={() => navigate(`/explore?category=${cat}`)} className="whitespace-nowrap rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground shadow-sm transition-all hover:border-primary hover:text-primary active:scale-95">
              {cat}
            </button>
          ))}
        </div>

        {/* Event Stories / News */}
        <section className="mb-7">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Newspaper className="h-3.5 w-3.5 text-primary" />
              <h2 className="font-display text-base font-bold text-foreground">
                {newsStories.length > 0 ? "Trending Now" : "Event Stories"}
              </h2>
            </div>
            <span className="text-[11px] font-medium text-primary">View all</span>
          </div>
          <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-1">
            {newsStories.length > 0
              ? newsStories.map((article) => (
                  <StoryCircle
                    key={article.id}
                    image={article.image || stories[0].image}
                    name={article.source}
                    onClick={() => window.open(article.url, "_blank")}
                  />
                ))
              : stories.map((s) => <StoryCircle key={s.id} image={s.image} name={s.name} />)
            }
          </div>
        </section>

        {/* Loading state */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <div className="flex items-center gap-1.5">
              {[0, 1, 2].map((i) => (
                <motion.div key={i} animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }} transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.15 }} className="h-2.5 w-2.5 rounded-full bg-primary" />
              ))}
            </div>
          </div>
        )}

        {/* Happening Now */}
        {liveEvents.length > 0 && (
          <section className="mb-7">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-foreground">Happening Now</h2>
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

        {/* Sports Section */}
        {sportsEvents && sportsEvents.length > 0 && (
          <section className="mb-7">
            <div className="mb-3 flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-secondary" />
              <h2 className="font-display text-base font-bold text-foreground">Sports Events</h2>
            </div>
            <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1">
              {sportsEvents.slice(0, 6).map((e) => {
                const card = externalToCard(e);
                return (
                  <div key={card.id} className="w-44 flex-shrink-0">
                    <EventCard event={card} compact />
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Featured */}
        {featured && (
          <section className="mb-7">
            <div onClick={() => navigate(`/event/${featured.id.split("-")[0]}`)} className="group relative cursor-pointer overflow-hidden rounded-2xl shadow-lg">
              <img src={featured.image} alt={featured.title} className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <div className="mb-1 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">Featured</span>
                </div>
                <h3 className="font-display text-lg font-bold text-white">{featured.title}</h3>
                <p className="mt-0.5 text-xs text-white/70">{featured.date} · {featured.location}</p>
              </div>
            </div>
          </section>
        )}

        {/* Upcoming - Infinite Scroll */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-foreground">Upcoming Events</h2>
            <button onClick={() => navigate("/explore")} className="text-[11px] font-medium text-primary">See all</button>
          </div>

          {!isLoading && upcomingEvents.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">No upcoming events yet. Be the first to post one!</p>
          )}

          <div className="space-y-3">
            {visibleUpcoming.map((event, i) => (
              <motion.div key={event.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.3 }} onClick={() => navigate(`/event/${event.id.split("-")[0]}`)} className="flex cursor-pointer items-center gap-3 rounded-2xl bg-card p-3 shadow-sm ring-1 ring-border/50 transition-all hover:shadow-md hover:ring-primary/20 active:scale-[0.99]">
                <img src={event.image} alt={event.title} className="h-16 w-16 rounded-xl object-cover" loading="lazy" />
                <div className="flex-1 min-w-0">
                  <h3 className="truncate text-sm font-semibold text-card-foreground">{event.title}</h3>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{event.date} · {event.time}</p>
                  <p className="text-[11px] text-muted-foreground">{event.location}</p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">{event.price}</span>
                  <span className="text-[10px] text-muted-foreground">{event.goingCount} going</span>
                </div>
              </motion.div>
            ))}
          </div>

          {upcomingEvents.length > 0 && (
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
