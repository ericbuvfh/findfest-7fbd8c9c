import { Menu, Bell, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import EventCard from "@/components/EventCard";
import StoryCircle from "@/components/StoryCircle";
import { getLiveEvents, getUpcomingEvents, stories, categories } from "@/data/events";
import logo from "@/assets/findfest-logo.png";

const HomePage = () => {
  const navigate = useNavigate();
  const liveEvents = getLiveEvents();
  const upcomingEvents = getUpcomingEvents();

  // Auto-scroll animation for live events
  const [liveIndex, setLiveIndex] = useState(0);
  const visibleCount = 2; // show 2 at a time in 2x1 grid, cycle pairs
  const totalPairs = Math.ceil(liveEvents.length / visibleCount);

  useEffect(() => {
    if (totalPairs <= 1) return;
    const timer = setInterval(() => {
      setLiveIndex((p) => (p + 1) % totalPairs);
    }, 4000);
    return () => clearInterval(timer);
  }, [totalPairs]);

  const currentLive = liveEvents.slice(
    liveIndex * visibleCount,
    liveIndex * visibleCount + visibleCount
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between bg-background/90 px-4 py-3 backdrop-blur-md">
        <button className="text-foreground">
          <Menu className="h-6 w-6" />
        </button>
        <div className="flex items-center gap-2">
          <img src={logo} alt="FindFest" className="h-8 w-8" />
          <span className="font-display text-lg font-bold text-foreground">FindFest</span>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate("/explore")}>
            <Search className="h-5 w-5 text-foreground" />
          </button>
          <button className="relative" onClick={() => navigate("/notifications")}>
            <Bell className="h-5 w-5 text-foreground" />
            <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-primary" />
          </button>
        </div>
      </header>

      <div className="px-4">
        {/* Categories */}
        <div className="mb-5 flex gap-2 overflow-x-auto hide-scrollbar">
          {categories.slice(0, 10).map((cat) => (
            <button
              key={cat}
              onClick={() => navigate(`/explore?category=${cat}`)}
              className="whitespace-nowrap rounded-full bg-muted px-4 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Event Stories */}
        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Event Stories</h2>
            <span className="text-xs text-muted-foreground">View all</span>
          </div>
          <div className="flex gap-3 overflow-x-auto hide-scrollbar">
            {stories.map((story) => (
              <StoryCircle key={story.id} image={story.image} name={story.name} />
            ))}
          </div>
        </section>

        {/* Happening Now - 2x2 animated grid */}
        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold">Happening Now</h2>
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-destructive" />
              </span>
            </div>
            <span className="text-xs text-muted-foreground">{liveEvents.length} live</span>
          </div>
          <div className="relative min-h-[280px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={liveIndex}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.4, ease: "easeInOut" }}
                className="grid grid-cols-2 gap-3"
              >
                {currentLive.map((event) => (
                  <EventCard key={event.id} event={event} compact />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
          {/* Dots indicator */}
          {totalPairs > 1 && (
            <div className="mt-3 flex justify-center gap-1.5">
              {Array.from({ length: totalPairs }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setLiveIndex(i)}
                  className={`h-1.5 rounded-full transition-all ${
                    i === liveIndex ? "w-5 bg-primary" : "w-1.5 bg-muted-foreground/30"
                  }`}
                />
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Events */}
        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Upcoming This Week</h2>
            <button
              onClick={() => navigate("/explore")}
              className="text-xs font-medium text-primary"
            >
              See all
            </button>
          </div>
          <div className="space-y-3">
            {upcomingEvents.map((event, i) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
                onClick={() => navigate(`/event/${event.id}`)}
                className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3 shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99]"
              >
                <img
                  src={event.image}
                  alt={event.title}
                  className="h-14 w-14 rounded-lg object-cover"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="truncate text-sm font-semibold text-card-foreground">
                    {event.title}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {event.date} · {event.time}
                  </p>
                  <p className="text-xs text-muted-foreground">{event.location}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground">
                    {event.price}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {event.goingCount} going
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default HomePage;
