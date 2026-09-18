import { Compass, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useEvents } from "@/hooks/useEvents";
import { useApprovedScrapedEvents } from "@/hooks/useScrapedEvents";
import { useExternalEvents } from "@/hooks/useExternalData";
import { categories } from "@/data/events";

interface DiscoveryItem {
  id: string;
  title: string;
  image: string;
  date: string;
  location: string;
  category: string;
  price: string;
}

const DiscoveryPage = () => {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const { data: dbEvents } = useEvents();
  const { data: scraped } = useApprovedScrapedEvents();
  const { data: external } = useExternalEvents();

  const items = useMemo<DiscoveryItem[]>(() => {
    const db = (dbEvents || []).map((e) => ({
      id: e.id,
      title: e.title,
      image: e.image_url || "/placeholder.svg",
      date: e.date,
      location: e.location,
      category: e.category,
      price: e.price || "Free",
    }));
    const scr = (scraped || []).map((e) => ({
      id: `scraped-${e.id}`,
      title: e.title,
      image: e.image_url || "/placeholder.svg",
      date: e.date || "",
      location: e.location || "",
      category: "Scraped",
      price: "Free",
    }));
    const ext = (external || []).map((e) => ({
      id: e.id,
      title: e.title,
      image: e.image_url || "/placeholder.svg",
      date: e.date,
      location: e.location,
      category: e.category,
      price: e.price,
    }));
    return [...db, ...scr, ...ext];
  }, [dbEvents, scraped, external]);

  const filtered = activeCategory ? items.filter((i) => i.category === activeCategory) : items;

  return (
    <div className="min-h-screen bg-card pb-28">
      <header className="sticky top-0 z-40 border-b border-border bg-card/90 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-primary" />
          <h1 className="font-display text-2xl text-foreground">Discovery</h1>
        </div>
        <p className="mt-0.5 text-[11px] text-muted-foreground">Browse everything happening around you</p>
      </header>

      <div className="flex gap-2 overflow-x-auto px-4 py-3 hide-scrollbar">
        <button
          onClick={() => setActiveCategory(null)}
          className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-medium ${!activeCategory ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground"}`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setActiveCategory(activeCategory === c ? null : c)}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-medium ${activeCategory === c ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground"}`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* TikTok-style square tiles */}
      <div className="grid grid-cols-2 gap-0.5 sm:grid-cols-3">
        {filtered.map((item, i) => (
          <motion.button
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.02, 0.3) }}
            onClick={() => navigate(`/event/${item.id}`)}
            className="group relative aspect-[3/4] overflow-hidden bg-muted text-left active:scale-[0.98]"
          >
            <img src={item.image} alt={item.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/10 to-transparent" />
            <span className="absolute right-1.5 top-1.5 rounded-full bg-card/90 px-2 py-0.5 text-[9px] font-semibold text-foreground backdrop-blur-sm">
              {item.price}
            </span>
            <div className="absolute bottom-1.5 left-2 right-2">
              <p className="line-clamp-2 text-[11px] font-bold uppercase leading-tight text-primary-foreground">{item.title}</p>
              <p className="truncate text-[9px] text-primary-foreground/80">{item.date}</p>
              <p className="truncate text-[9px] text-primary-foreground/70">{item.location}</p>
            </div>
          </motion.button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-20">
          <Sparkles className="h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">Nothing here yet</p>
        </div>
      )}
    </div>
  );
};

export default DiscoveryPage;
