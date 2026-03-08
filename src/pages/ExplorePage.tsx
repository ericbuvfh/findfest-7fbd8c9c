import {
  Search,
  Mic,
  ArrowLeft,
  X,
  Clock,
  TrendingUp,
  SlidersHorizontal,
  ChevronDown,
  Compass,
  Flame,
  Sparkles,
} from "lucide-react";
import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import FeedEventCard from "@/components/FeedEventCard";
import { events, categories, getTrendingEvents, type Event } from "@/data/events";
import { useAuth } from "@/contexts/AuthContext";

const ITEMS_PER_PAGE = 6;

const defaultRecent = [
  "Beach party Mombasa",
  "Music fest Nairobi",
  "Tech meetup",
  "Gospel Sunday",
];

const priceFilters = ["All", "Free", "Under KSh 500", "Under KSh 1000", "KSh 1000+"];

type ExploreTab = "discover" | "trending" | "made-for-you";

const tabConfig: { key: ExploreTab; label: string; icon: typeof Compass }[] = [
  { key: "discover", label: "Discover", icon: Compass },
  { key: "trending", label: "Trending", icon: Flame },
  { key: "made-for-you", label: "For You", icon: Sparkles },
];

/* eslint-disable @typescript-eslint/no-explicit-any */
const ExplorePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category");
  const { profile } = useAuth();

  const [activeTab, setActiveTab] = useState<ExploreTab>("discover");
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(initialCategory);
  const [recentSearches, setRecentSearches] = useState(defaultRecent);
  const [showFilters, setShowFilters] = useState(false);
  const [priceFilter, setPriceFilter] = useState("All");
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [isListening, setIsListening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const startVoiceSearch = useCallback(() => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      alert("Voice search is not supported in your browser.");
      return;
    }
    const recognition = new SpeechRecognitionAPI();
    recognition.lang = "en-KE";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognitionRef.current = recognition;
    setIsListening(true);

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join("");
      setQuery(transcript);
      if (event.results[0].isFinal) {
        handleSearch(transcript);
        setIsListening(false);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  }, []);

  const stopVoiceSearch = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  // Infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setVisibleCount((p) => p + ITEMS_PER_PAGE);
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, []);

  // Reset on tab/filter change
  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [activeTab, activeCategory, query, priceFilter]);

  const handleSearch = (term: string) => {
    setQuery(term);
    setIsFocused(false);
    if (term && !recentSearches.includes(term)) {
      setRecentSearches((prev) => [term, ...prev.slice(0, 5)]);
    }
  };

  const removeRecent = (term: string) => {
    setRecentSearches((prev) => prev.filter((s) => s !== term));
  };

  const applyPriceFilter = useCallback(
    (pool: Event[]) => {
      if (priceFilter === "All") return pool;
      if (priceFilter === "Free") return pool.filter((e) => e.price === "Free");
      if (priceFilter === "Under KSh 500")
        return pool.filter((e) => e.price === "Free" || parseInt(e.price.replace(/\D/g, "")) < 500);
      if (priceFilter === "Under KSh 1000")
        return pool.filter((e) => e.price === "Free" || parseInt(e.price.replace(/\D/g, "")) < 1000);
      return pool.filter((e) => e.price !== "Free" && parseInt(e.price.replace(/\D/g, "")) >= 1000);
    },
    [priceFilter]
  );

  // User's favorite categories for weighted discovery
  const userCategories = profile?.favorite_categories || [];

  // Tab-specific event pools
  const tabEvents = useMemo(() => {
    let pool = [...events];

    // Apply search query
    if (query) {
      const q = query.toLowerCase();
      pool = pool.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q)
      );
    }

    // Apply category filter
    if (activeCategory) {
      pool = pool.filter((e) => e.category === activeCategory);
    }

    // Apply price filter
    pool = applyPriceFilter(pool);

    if (activeTab === "discover") {
      // 60% user-preferred categories, 40% everything else, shuffled
      if (userCategories.length > 0 && !activeCategory && !query) {
        const preferred = pool.filter((e) => userCategories.includes(e.category));
        const other = pool.filter((e) => !userCategories.includes(e.category));
        const shuffled: Event[] = [];
        let pi = 0, oi = 0;
        while (pi < preferred.length || oi < other.length) {
          // 60/40 ratio
          if (pi < preferred.length && (Math.random() < 0.6 || oi >= other.length)) {
            shuffled.push(preferred[pi++]);
          } else if (oi < other.length) {
            shuffled.push(other[oi++]);
          }
        }
        return shuffled;
      }
      return pool;
    }

    if (activeTab === "trending") {
      // Sort by popularity (going + rsvp count)
      return [...pool].sort((a, b) => (b.goingCount + b.rsvpCount) - (a.goingCount + a.rsvpCount));
    }

    if (activeTab === "made-for-you") {
      // Heavily weighted toward user's categories
      if (userCategories.length > 0) {
        const preferred = pool.filter((e) => userCategories.includes(e.category));
        const other = pool.filter((e) => !userCategories.includes(e.category));
        return [...preferred, ...other];
      }
      // Fallback: trending
      return [...pool].sort((a, b) => b.goingCount - a.goingCount);
    }

    return pool;
  }, [activeTab, query, activeCategory, priceFilter, userCategories, applyPriceFilter]);

  const visible = tabEvents.slice(0, visibleCount);
  const hasMore = visibleCount < tabEvents.length;
  const topSearches = getTrendingEvents().slice(0, 4);
  const isSearching = !!query;

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-4 pt-4">
        {/* Header */}
        <div className="mb-4 flex items-center gap-3">
          <button onClick={() => navigate("/")}>
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <h1 className="font-display text-xl font-bold flex-1">Explore</h1>
        </div>

        {/* Search Bar */}
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-card px-4 py-3 shadow-sm ring-1 ring-transparent transition-all focus-within:ring-primary/30">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search events, artists, venues..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query) handleSearch(query);
            }}
            className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <button onClick={() => { setQuery(""); inputRef.current?.focus(); }}>
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
          <button
            onClick={isListening ? stopVoiceSearch : startVoiceSearch}
            className={`rounded-full p-1.5 transition-colors ${
              isListening
                ? "bg-destructive/20 animate-pulse"
                : "bg-muted hover:bg-primary/10"
            }`}
          >
            <Mic className={`h-4 w-4 ${isListening ? "text-destructive" : "text-muted-foreground"}`} />
          </button>
        </div>

        {/* TikTok-style tabs */}
        <div className="mb-4 flex items-center gap-1 rounded-xl bg-muted/60 p-1">
          {tabConfig.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <tab.icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Categories horizontal scroll */}
        <div className="mb-3 flex gap-2 overflow-x-auto hide-scrollbar">
          <button
            onClick={() => setActiveCategory(null)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-medium transition-colors ${
              !activeCategory
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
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

        {/* Filters toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="mb-3 flex items-center gap-1.5 rounded-lg bg-card px-3 py-2 text-xs font-medium text-muted-foreground shadow-sm transition-colors hover:text-foreground"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
          <ChevronDown className={`h-3 w-3 transition-transform ${showFilters ? "rotate-180" : ""}`} />
        </button>

        {/* Filter options */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 overflow-hidden rounded-xl bg-card p-4 shadow-sm"
            >
              <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">Price</p>
              <div className="flex flex-wrap gap-2">
                {priceFilters.map((f) => (
                  <button
                    key={f}
                    onClick={() => setPriceFilter(f)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
                      priceFilter === f
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Recent Searches (show when focused and no query) */}
        {isFocused && !query && (
          <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold text-foreground">Recent</span>
              </div>
              <button onClick={() => setRecentSearches([])} className="text-[10px] text-primary">
                Clear all
              </button>
            </div>
            <div className="space-y-1">
              {recentSearches.map((term) => (
                <div key={term} className="flex items-center justify-between rounded-lg px-2 py-2.5 transition-colors hover:bg-muted">
                  <button onClick={() => handleSearch(term)} className="flex-1 text-left text-sm text-foreground">
                    {term}
                  </button>
                  <button onClick={() => removeRecent(term)}>
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </div>
              ))}
            </div>
          </motion.section>
        )}

        {/* Top Searches (show when on discover, no search, not focused) */}
        {activeTab === "discover" && !isSearching && !isFocused && !activeCategory && (
          <section className="mb-6">
            <div className="mb-3 flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold text-foreground">Top Searches</span>
            </div>
            <div className="space-y-2">
              {topSearches.map((event, i) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => navigate(`/event/${event.id}`)}
                  className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-2.5 shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {i + 1}
                  </span>
                  <img src={event.image} alt={event.title} className="h-10 w-10 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-card-foreground">{event.title}</p>
                    <p className="text-[11px] text-muted-foreground">{event.goingCount} going · {event.category}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Tab heading */}
        <div className="mb-3 flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {activeTab === "discover" && "Discover Events"}
            {activeTab === "trending" && "🔥 Trending Now"}
            {activeTab === "made-for-you" && "✨ Made for You"}
          </h2>
          <span className="text-[10px] text-muted-foreground">
            {tabEvents.length} events
          </span>
        </div>

        {/* Event feed - infinite scroll */}
        <div className="space-y-4">
          {visible.map((event, i) => (
            <motion.div
              key={`${event.id}-${activeTab}-${i}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min((i % ITEMS_PER_PAGE) * 0.04, 0.3), duration: 0.25 }}
            >
              <FeedEventCard event={event} />
            </motion.div>
          ))}
        </div>

        {/* Infinite scroll loader */}
        {hasMore && (
          <div ref={loaderRef} className="flex justify-center py-8">
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1, 0.8] }}
                  transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.15 }}
                  className="h-2 w-2 rounded-full bg-primary"
                />
              ))}
            </div>
          </div>
        )}

        {tabEvents.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            No events found. Try a different search or category.
          </p>
        )}
      </div>
    </div>
  );
};

export default ExplorePage;
