import { ArrowLeft, LogIn, Plus, CalendarDays } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useMyEvents } from "@/hooks/useEvents";
import EventList from "@/components/profile/EventList";

const MyEventsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [showAnalytics, setShowAnalytics] = useState<string | null>(null);
  const { data: myEvents = [] } = useMyEvents(user?.id);

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6">
        <LogIn className="h-12 w-12 text-primary" />
        <h2 className="font-display text-xl font-bold text-foreground">Sign in to see your events</h2>
        <button onClick={() => navigate("/auth")} className="rounded-xl bg-primary px-8 py-3 font-display text-sm font-bold text-primary-foreground shadow-lg">Sign In</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center justify-between px-4 py-4">
        <button onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5 text-foreground" /></button>
        <div className="flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-primary" />
          <h1 className="font-display text-lg font-bold">My Events</h1>
        </div>
        <button onClick={() => navigate("/post")} className="rounded-full bg-primary p-1.5 active:scale-90">
          <Plus className="h-4 w-4 text-primary-foreground" />
        </button>
      </header>

      <div className="px-4">
        <AnimatePresence mode="wait">
          <EventList events={myEvents} activeTab="my-events" showAnalytics={showAnalytics} onToggleAnalytics={setShowAnalytics} />
        </AnimatePresence>
      </div>
    </div>
  );
};

export default MyEventsPage;
