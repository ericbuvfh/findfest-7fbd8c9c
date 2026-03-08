import {
  Search,
  Mic,
  ArrowLeft,
  X,
  Clock,
  TrendingUp,
  SlidersHorizontal,
  ChevronDown,
} from "lucide-react";
import { useState, useCallback, useRef, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import EventCard from "@/components/EventCard";
import { events, categories, getTrendingEvents } from "@/data/events";

const ITEMS_PER_PAGE = 8;

// Mock recent searches
const defaultRecent = [
  "Beach party Mombasa",
  "Music fest Nairobi",
  "Tech meetup",
  "Gospel Sunday",
];

// Filter options
const priceFilters = ["All", "Free", "Under KSh 500", "Under KSh 1000", "KSh 1000+"];
const dateFilters = ["Any time", "Today", "This week", "This month"];

const ExplorePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category");

  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(initialCategory);
  const [recentSearches, setRecentSearches] = useState(defaultRecent);
  const [showFilters, setShowFilters] = useState(false);
  const [priceFilter, setPriceFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("Any time");
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const inputRef = useRef<HTMLInputElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);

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

  // Reset on category change
  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [activeCategory, query, priceFilter, dateFilter]);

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

  const applyFilters = useCallback(
    (pool: typeof events) => {
      let filtered = pool;

      if (priceFilter === "Free") {
        filtered = filtered.filter((e) => e.price === "Free");
      } else if (priceFilter === "Under KSh 500") {
        filtered = filtered.filter(
          (e) => e.price === "Free" || parseInt(e.price.replace(/\D/g, "")) < 500
        );
      } else if (priceFilter === "Under KSh 1000") {
        filtered = filtered.filter(
          (e) => e.price === "Free" || parseInt(e.price.replace(/\D/g, "")) < 1000
        );
      } else if (priceFilter === "KSh 1000+") {
        filtered = filtered.filter(
          (e) => e.price !== "Free" && parseInt(e.price.replace(/\D/g, "")) >= 1000
        );
      }

      return filtered;
    },
    [priceFilter]
  );

  const getFilteredEvents = () => {
    let pool = [...events];

    if (query) {
      const q = query.toLowerCase();
      pool = pool.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q)
      );
    }

    if (activeCategory) {
      pool = pool.filter((e) => e.category === activeCategory);
    }

    pool = applyFilters(pool);
    return pool;
  };

  const filtered = getFilteredEvents();
  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;
  const topSearches = getTrendingEvents().slice(0, 4);
  const isSearching = query || activeCategory;

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-4 pt-4">
        {/* Header */}
        <div className="mb-4 flex items-center gap-3">
          <button onClick={() => navigate("/")}>
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <h1 className="font-display text-xl font-bold">Search</h1>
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
          <button className="rounded-full bg-muted p-1.5 transition-colors hover:bg-primary/10">
            <Mic className="h-4 w-4 text-muted-foreground" />
          </button>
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
          <ChevronDown
            className={`h-3 w-3 transition-transform ${showFilters ? "rotate-180" : ""}`}
          />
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
              <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                Price
              </p>
              <div className="mb-3 flex flex-wrap gap-2">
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
              <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                Date
              </p>
              <div className="flex flex-wrap gap-2">
                {dateFilters.map((f) => (
                  <button
                    key={f}
                    onClick={() => setDateFilter(f)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
                      dateFilter === f
                        ? "bg-secondary text-secondary-foreground"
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
          <motion.section
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6"
          >
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-xs font-semibold text-foreground">Recent</span>
              </div>
              <button
                onClick={() => setRecentSearches([])}
                className="text-[10px] text-primary"
              >
                Clear all
              </button>
            </div>
            <div className="space-y-1">
              {recentSearches.map((term) => (
                <div
                  key={term}
                  className="flex items-center justify-between rounded-lg px-2 py-2.5 transition-colors hover:bg-muted"
                >
                  <button
                    onClick={() => handleSearch(term)}
                    className="flex-1 text-left text-sm text-foreground"
                  >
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

        {/* Top Searches (show when no active search) */}
        {!isSearching && !isFocused && (
          <section className="mb-6">
            <div className="mb-3 flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold text-foreground">
                Top Searches
              </span>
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
                  <img
                    src={event.image}
                    alt={event.title}
                    className="h-10 w-10 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-card-foreground">
                      {event.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {event.goingCount} going · {event.category}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}

        {/* Search Results - compressed cards */}
        {isSearching && (
          <>
            <p className="mb-3 text-xs text-muted-foreground">
              {filtered.length} result{filtered.length !== 1 ? "s" : ""}
              {activeCategory ? ` in ${activeCategory}` : ""}
            </p>
            <div className="space-y-2">
              {visible.map((event, i) => (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: (i % ITEMS_PER_PAGE) * 0.04, duration: 0.25 }}
                  onClick={() => navigate(`/event/${event.id}`)}
                  className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3 shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99]"
                >
                  <img
                    src={event.image}
                    alt={event.title}
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-card-foreground">
                      {event.title}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {event.date} · {event.time}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{event.location}</p>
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

            {filtered.length === 0 && (
              <p className="mt-8 text-center text-sm text-muted-foreground">
                No events found. Try a different search.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ExplorePage;
