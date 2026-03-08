import { Search, Mic } from "lucide-react";
import { useState } from "react";
import EventCard from "@/components/EventCard";
import { events, categories } from "@/data/events";

const ExplorePage = () => {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const filtered = events.filter((e) => {
    const matchesQuery = e.title.toLowerCase().includes(query.toLowerCase());
    const matchesCat = !activeCategory || e.category === activeCategory;
    return matchesQuery && matchesCat;
  });

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-4 pt-4">
        <h1 className="mb-4 font-display text-2xl font-bold">Explore</h1>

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

        {/* Categories */}
        <div className="mb-5 flex gap-2 overflow-x-auto hide-scrollbar">
          {categories.slice(0, 8).map((cat) => (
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

        {/* Tabs */}
        <div className="mb-4 flex gap-4 border-b border-border">
          {["Discover", "Trending", "Made for you"].map((tab, i) => (
            <button
              key={tab}
              className={`pb-2 text-sm font-medium transition-colors ${
                i === 0
                  ? "border-b-2 border-primary text-primary"
                  : "text-muted-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} compact />
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            No events found. Try a different search.
          </p>
        )}
      </div>
    </div>
  );
};

export default ExplorePage;
