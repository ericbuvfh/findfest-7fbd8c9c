import { Search, Mic, Sparkles, ArrowLeft } from "lucide-react";
import { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import EventCard from "@/components/EventCard";
import {
  events,
  categories,
  getTrendingEvents,
  getEventsByCategory,
} from "@/data/events";

type Tab = "discover" | "trending" | "made-for-you";

const ITEMS_PER_PAGE = 6;

// Simulated user preferred categories (would come from onboarding)
const userCategories = ["Music", "Party", "Concert"];

const ExplorePage = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("discover");
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [aiSearching, setAiSearching] = useState(false);
  const [aiResults, setAiResults] = useState<typeof events | null>(null);
  const loaderRef = useRef<HTMLDivElement>(null);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((p) => p + ITEMS_PER_PAGE);
        }
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [activeTab]);

  // Reset visible count on tab change
  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
    setAiResults(null);
  }, [activeTab]);

  const getDiscoverEvents = useCallback(() => {
    let pool = [...events];
    // 60% from user's preferred categories
    const preferred = getEventsByCategory(userCategories);
    const others = pool.filter((e) => !userCategories.includes(e.category));
    const shuffled = [...preferred, ...others];
    return shuffled;
  }, []);

  const getMadeForYouEvents = useCallback(() => {
    // Personalized: sort by matching user categories first, then by popularity
    return [...events].sort((a, b) => {
      const aMatch = userCategories.includes(a.category) ? 1 : 0;
      const bMatch = userCategories.includes(b.category) ? 1 : 0;
      if (bMatch !== aMatch) return bMatch - aMatch;
      return b.goingCount - a.goingCount;
    });
  }, []);

  const getFilteredEvents = () => {
    let pool: typeof events;
    switch (activeTab) {
      case "trending":
        pool = getTrendingEvents();
        break;
      case "made-for-you":
        pool = aiResults || getMadeForYouEvents();
        break;
      default:
        pool = getDiscoverEvents();
    }

    if (query) {
      pool = pool.filter((e) =>
        e.title.toLowerCase().includes(query.toLowerCase())
      );
    }
    if (activeCategory) {
      pool = pool.filter((e) => e.category === activeCategory);
    }
    return pool;
  };

  const filtered = getFilteredEvents();
  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const handleAiSearch = () => {
    setAiSearching(true);
    // Simulate AI picking events
    setTimeout(() => {
      const picked = [...events]
        .sort(() => Math.random() - 0.5)
        .slice(0, 6);
      setAiResults(picked);
      setAiSearching(false);
    }, 2000);
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "discover", label: "Discover" },
    { key: "trending", label: "Trending" },
    { key: "made-for-you", label: "Made for you" },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-4 pt-4">
        {/* Header */}
        <div className="mb-4 flex items-center gap-3">
          <button onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <h1 className="font-display text-2xl font-bold">Explore</h1>
        </div>

        {/* Search Bar */}
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-card px-4 py-3 shadow-sm">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search events..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <Mic className="h-5 w-5 text-muted-foreground" />
        </div>

        {/* Tabs - TikTok style */}
        <div className="mb-4 flex border-b border-border">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative flex-1 pb-2.5 text-center text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? "text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {tab.label}
              {activeTab === tab.key && (
                <motion.div
                  layoutId="tab-indicator"
                  className="absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full bg-primary"
                />
              )}
            </button>
          ))}
        </div>

        {/* Categories - horizontal scroll */}
        <div className="mb-4 flex gap-2 overflow-x-auto hide-scrollbar">
          {categories.slice(0, 10).map((cat) => (
            <button
              key={cat}
              onClick={() =>
                setActiveCategory(activeCategory === cat ? null : cat)
              }
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                activeCategory === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* AI Button for Made for you */}
        {activeTab === "made-for-you" && (
          <motion.button
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={handleAiSearch}
            disabled={aiSearching}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/20 bg-accent py-3 text-sm font-semibold text-accent-foreground transition-all hover:bg-primary hover:text-primary-foreground disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            {aiSearching ? "AI is finding events for you..." : "Let AI choose events for you"}
          </motion.button>
        )}

        {/* AI Loading animation */}
        <AnimatePresence>
          {aiSearching && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 flex flex-col items-center gap-2 rounded-xl bg-card p-6"
            >
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={{ y: [0, -8, 0] }}
                    transition={{
                      repeat: Infinity,
                      duration: 0.6,
                      delay: i * 0.15,
                    }}
                    className="h-2 w-2 rounded-full bg-primary"
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Checking events near you...
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Trending badge for trending tab */}
        {activeTab === "trending" && (
          <div className="mb-3 flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              Sorted by popularity
            </span>
            <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-bold text-destructive">
              🔥 HOT
            </span>
          </div>
        )}

        {/* Results Grid */}
        <div className="grid grid-cols-2 gap-3">
          {visible.map((event, i) => (
            <motion.div
              key={`${activeTab}-${event.id}-${i}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (i % ITEMS_PER_PAGE) * 0.05, duration: 0.3 }}
            >
              <EventCard event={event} compact />
            </motion.div>
          ))}
        </div>

        {/* Infinite scroll loader */}
        {hasMore && (
          <div ref={loaderRef} className="flex justify-center py-6">
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                  className="h-2 w-2 rounded-full bg-primary"
                />
              ))}
            </div>
          </div>
        )}

        {filtered.length === 0 && !aiSearching && (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            No events found. Try a different search.
          </p>
        )}
      </div>
    </div>
  );
};

export default ExplorePage;
