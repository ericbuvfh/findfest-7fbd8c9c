import {
  ArrowLeft,
  MapPin,
  List,
  Map as MapIcon,
  SlidersHorizontal,
  Navigation,
} from "lucide-react";
import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { events } from "@/data/events";
import GoogleMap from "@/components/GoogleMap";

const distanceOptions = ["1 km", "5 km", "10 km", "25 km", "50 km"];
const typeOptions = ["All", "Music", "Party", "Community", "Seminar", "Gaming"];

const MapView = () => {
  const navigate = useNavigate();
  const [view, setView] = useState<"list" | "map">("list");
  const [distance, setDistance] = useState("10 km");
  const [eventType, setEventType] = useState("All");
  const [showFilters, setShowFilters] = useState(false);

  const filtered = events.filter((e) =>
    eventType === "All" ? true : e.category === eventType
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <h1 className="font-display text-xl font-bold">Map View</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="rounded-full bg-card p-2 shadow-sm"
          >
            <SlidersHorizontal className="h-4 w-4 text-foreground" />
          </button>
        </div>
      </header>

      {/* View Toggle */}
      <div className="mx-4 mb-3 flex gap-1 rounded-lg bg-muted p-1">
        <button
          onClick={() => setView("list")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
            view === "list" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          <List className="h-3.5 w-3.5" /> List
        </button>
        <button
          onClick={() => setView("map")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
            view === "map" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          <MapIcon className="h-3.5 w-3.5" /> Map
        </button>
      </div>

      {/* Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-4 mb-3 overflow-hidden rounded-xl bg-card p-4 shadow-sm"
          >
            <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
              Distance
            </p>
            <div className="mb-3 flex flex-wrap gap-2">
              {distanceOptions.map((d) => (
                <button
                  key={d}
                  onClick={() => setDistance(d)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
                    distance === d
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
            <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
              Event Type
            </p>
            <div className="flex flex-wrap gap-2">
              {typeOptions.map((t) => (
                <button
                  key={t}
                  onClick={() => setEventType(t)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors ${
                    eventType === t
                      ? "bg-secondary text-secondary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Location indicator */}
      <div className="mx-4 mb-3 flex items-center gap-2 rounded-lg bg-accent/50 px-3 py-2">
        <Navigation className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs text-accent-foreground">
          Showing events within <strong>{distance}</strong> of your location
        </span>
      </div>

      <AnimatePresence mode="wait">
        {/* Map View */}
        {view === "map" && (
          <motion.div
            key="map"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative mx-4 h-[400px] overflow-hidden rounded-xl"
          >
            {/* Map background */}
            <div className="h-full w-full gradient-teal">
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="rounded-lg bg-card/80 px-4 py-2 text-xs font-medium text-card-foreground backdrop-blur-sm">
                  Google Maps integration coming soon
                </p>
              </div>

              {/* Event pins */}
              {filtered.slice(0, 8).map((event, i) => {
                const positions = [
                  { top: "15%", left: "25%" }, { top: "30%", left: "65%" },
                  { top: "50%", left: "20%" }, { top: "40%", left: "80%" },
                  { top: "65%", left: "45%" }, { top: "20%", left: "50%" },
                  { top: "75%", left: "70%" }, { top: "55%", left: "35%" },
                ];
                const pos = positions[i % positions.length];
                return (
                  <motion.div
                    key={event.id}
                    initial={{ scale: 0, y: -20 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ delay: i * 0.1, type: "spring" }}
                    className="absolute cursor-pointer"
                    style={{ top: pos.top, left: pos.left }}
                    onClick={() => navigate(`/event/${event.id}`)}
                  >
                    <div className="flex flex-col items-center">
                      <div className="rounded-full bg-primary p-1.5 shadow-lg">
                        <MapPin className="h-4 w-4 text-primary-foreground" />
                      </div>
                      <div className="mt-1 max-w-[80px] rounded bg-card/90 px-1.5 py-0.5 text-center shadow-sm backdrop-blur-sm">
                        <p className="truncate text-[8px] font-semibold text-card-foreground">
                          {event.title}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* List View */}
        {view === "list" && (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-2 px-4"
          >
            {filtered.map((event, i) => (
              <motion.div
                key={event.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => navigate(`/event/${event.id}`)}
                className="flex cursor-pointer gap-3 rounded-xl bg-card p-3 shadow-sm transition-transform active:scale-[0.99]"
              >
                <img
                  src={event.image}
                  alt={event.title}
                  className="h-16 w-20 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold text-card-foreground">
                    {event.title}
                  </h3>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <MapPin className="h-3 w-3 text-primary" />
                    {event.location}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {event.date} · {event.time}
                  </p>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-medium text-accent-foreground">
                    {event.price}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {event.goingCount} going
                  </span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MapView;
