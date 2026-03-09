import { Plus, BarChart3, Trash2, Edit2, Check, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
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
  const { toast } = useToast();
  const qc = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDelete = async () => {
    if (selectedIds.size === 0) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from("events")
        .delete()
        .in("id", Array.from(selectedIds));
      if (error) throw error;
      qc.invalidateQueries({ queryKey: ["events"] });
      qc.invalidateQueries({ queryKey: ["my-events"] });
      toast({ title: `${selectedIds.size} event(s) deleted` });
      setSelectedIds(new Set());
      setSelectMode(false);
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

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
    <div>
      {/* Select mode controls */}
      {activeTab === "my-events" && (
        <div className="mb-3 flex items-center justify-between">
          <button
            onClick={() => { setSelectMode(!selectMode); setSelectedIds(new Set()); }}
            className="text-xs font-medium text-primary"
          >
            {selectMode ? "Cancel" : "Select"}
          </button>
          {selectMode && selectedIds.size > 0 && (
            <div className="flex gap-2">
              {selectedIds.size === 1 && (
                <button
                  onClick={() => navigate(`/event/${Array.from(selectedIds)[0]}`)}
                  className="flex items-center gap-1 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
                >
                  <Edit2 className="h-3 w-3" /> View
                </button>
              )}
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex items-center gap-1 rounded-lg bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive"
              >
                <Trash2 className="h-3 w-3" /> Delete ({selectedIds.size})
              </button>
            </div>
          )}
        </div>
      )}

      <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
        {events.map((event) => (
          <div key={event.id}>
            <div
              onClick={() => {
                if (selectMode) {
                  toggleSelect(event.id);
                  return;
                }
                if (activeTab === "my-events") {
                  onToggleAnalytics(showAnalytics === event.id ? null : event.id);
                } else {
                  navigate(`/event/${event.id}`);
                }
              }}
              className={`flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3 shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99] ${
                selectMode && selectedIds.has(event.id) ? "ring-2 ring-primary" : ""
              }`}
            >
              {selectMode && (
                <div className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  selectedIds.has(event.id) ? "border-primary bg-primary" : "border-muted-foreground"
                }`}>
                  {selectedIds.has(event.id) && <Check className="h-3 w-3 text-primary-foreground" />}
                </div>
              )}
              {event.image_url && (
                <img src={event.image_url} alt={event.title} className="h-14 w-14 rounded-lg object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-card-foreground">{event.title}</h3>
                <p className="text-[11px] text-muted-foreground">{event.date} · {event.time}</p>
              </div>
              {!selectMode && activeTab === "my-events" && <BarChart3 className="h-4 w-4 text-primary" />}
            </div>

            <AnimatePresence>
              {showAnalytics === event.id && activeTab === "my-events" && !selectMode && (
                <EventAnalytics eventId={event.id} />
              )}
            </AnimatePresence>
          </div>
        ))}
      </motion.div>
    </div>
  );
};

export default EventList;
