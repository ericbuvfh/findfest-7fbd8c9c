import { Plus, BarChart3 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import type { DbEvent } from "@/hooks/useEvents";
import type { ProfileTab } from "./ProfileTabs";
import EventAnalytics from "./EventAnalytics";

interface EventListProps {
  events: DbEvent[];
  activeTab: ProfileTab;
  showAnalytics: string | null;
  onToggleAnalytics: (id: string | null) => void;
}

const EventList = ({ events, activeTab, showAnalytics, onToggleAnalytics }: EventListProps) => {
  const navigate = useNavigate();

  if (events.length === 0) {
    return (
      <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-3 py-16">
        <button
          onClick={() => navigate("/post")}
          className="flex h-24 w-24 items-center justify-center rounded-full bg-primary/10 transition-transform hover:scale-105 active:scale-95"
        >
          <Plus className="h-12 w-12 text-primary" />
        </button>
        <p className="text-sm font-semibold text-foreground">Create your first event</p>
        <p className="text-xs text-muted-foreground">Share your event with the world</p>
      </motion.div>
    );
  }

  return (
    <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
      {events.map((event) => (
        <div key={event.id}>
          <div
            onClick={() => {
              if (activeTab === "my-events") {
                onToggleAnalytics(showAnalytics === event.id ? null : event.id);
              } else {
                navigate(`/event/${event.id}`);
              }
            }}
            className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3 shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99]"
          >
            {event.image_url && (
              <img src={event.image_url} alt={event.title} className="h-14 w-14 rounded-lg object-cover" />
            )}
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-semibold text-card-foreground">{event.title}</h3>
              <p className="text-[11px] text-muted-foreground">{event.date} · {event.time}</p>
            </div>
            {activeTab === "my-events" && <BarChart3 className="h-4 w-4 text-primary" />}
          </div>

          <AnimatePresence>
            {showAnalytics === event.id && activeTab === "my-events" && (
              <EventAnalytics eventId={event.id} />
            )}
          </AnimatePresence>
        </div>
      ))}
    </motion.div>
  );
};

export default EventList;
