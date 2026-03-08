import {
  Settings,
  Plus,
  Menu,
  Camera,
  BarChart3,
  Eye,
  Share2,
  MessageCircle,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { events } from "@/data/events";

type ProfileTab = "my-events" | "scheduled" | "approved" | "attended" | "favorites";

// Mock user data
const user = {
  name: "John Doe",
  username: "@johndoe",
  bio: "Event enthusiast 🎉 | Nairobi | Always looking for the next vibe",
  avatar: "",
  favoriteCategories: ["Music", "Party", "Concert"],
};

// Mock event states
const myEvents = events.slice(0, 2);
const scheduledEvents = events.slice(2, 5);
const approvedEvents = events.slice(0, 3);
const attendedEvents = events.slice(3, 6);
const favoriteEvents = events.slice(1, 5);

const tabs: { key: ProfileTab; label: string }[] = [
  { key: "my-events", label: "My Events" },
  { key: "scheduled", label: "Scheduled" },
  { key: "approved", label: "Approved" },
  { key: "attended", label: "Attended" },
  { key: "favorites", label: "Favorites" },
];

const ProfilePage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<ProfileTab>("my-events");
  const [showAnalytics, setShowAnalytics] = useState<string | null>(null);

  const getTabEvents = () => {
    switch (activeTab) {
      case "my-events": return myEvents;
      case "scheduled": return scheduledEvents;
      case "approved": return approvedEvents;
      case "attended": return attendedEvents;
      case "favorites": return favoriteEvents;
    }
  };

  const tabEvents = getTabEvents();

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-4">
        <button onClick={() => navigate("/settings")}>
          <Menu className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="font-display text-lg font-bold">Profile</h1>
        <button onClick={() => navigate("/settings")}>
          <Settings className="h-5 w-5 text-foreground" />
        </button>
      </header>

      {/* Profile Card */}
      <div className="px-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
              <span className="font-display text-2xl font-bold text-muted-foreground">
                {user.name.split(" ").map((n) => n[0]).join("")}
              </span>
            </div>
            <button className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary shadow-md">
              <Camera className="h-3.5 w-3.5 text-primary-foreground" />
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-foreground">{user.name}</h2>
            <p className="text-sm text-primary">{user.username}</p>
            <p className="mt-1 text-xs text-muted-foreground">{user.bio}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-4 flex gap-2">
          {[
            { label: "Events", value: myEvents.length },
            { label: "Attended", value: attendedEvents.length },
            { label: "Favorites", value: favoriteEvents.length },
          ].map((s) => (
            <div key={s.label} className="flex-1 rounded-xl bg-card p-3 text-center shadow-sm">
              <p className="font-display text-lg font-bold text-foreground">{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Favorite categories - IG highlights style */}
        <div className="mt-4 flex gap-3 overflow-x-auto hide-scrollbar">
          {user.favoriteCategories.map((cat) => (
            <div key={cat} className="flex flex-col items-center gap-1">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-primary bg-primary/10">
                <span className="text-[10px] font-bold text-primary">{cat.slice(0, 3)}</span>
              </div>
              <span className="text-[10px] text-muted-foreground">{cat}</span>
            </div>
          ))}
          <div className="flex flex-col items-center gap-1">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/30">
              <Plus className="h-5 w-5 text-muted-foreground" />
            </div>
            <span className="text-[10px] text-muted-foreground">Add</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex gap-1 overflow-x-auto px-4 hide-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setActiveTab(tab.key); setShowAnalytics(null); }}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-[10px] font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-4 px-4">
        <AnimatePresence mode="wait">
          {tabEvents.length === 0 && activeTab === "my-events" ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center gap-3 py-12"
            >
              <button
                onClick={() => navigate("/post")}
                className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10"
              >
                <Plus className="h-10 w-10 text-primary" />
              </button>
              <p className="text-sm font-medium text-foreground">Create your first event</p>
              <p className="text-xs text-muted-foreground">Share your event with the world</p>
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              {tabEvents.map((event) => (
                <div key={event.id}>
                  <div
                    onClick={() => {
                      if (activeTab === "my-events") {
                        setShowAnalytics(showAnalytics === event.id ? null : event.id);
                      } else {
                        navigate(`/event/${event.id}`);
                      }
                    }}
                    className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3 shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99]"
                  >
                    <img
                      src={event.image}
                      alt={event.title}
                      className="h-14 w-14 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-card-foreground">
                        {event.title}
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
                        {event.date} · {event.time}
                      </p>
                    </div>
                    {activeTab === "my-events" && (
                      <BarChart3 className="h-4 w-4 text-primary" />
                    )}
                    {activeTab === "scheduled" && (
                      <span className="rounded-full bg-secondary/10 px-2 py-0.5 text-[9px] font-bold text-secondary">
                        Upcoming
                      </span>
                    )}
                  </div>

                  {/* Analytics panel for my events */}
                  <AnimatePresence>
                    {showAnalytics === event.id && activeTab === "my-events" && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-1 overflow-hidden rounded-xl bg-card p-4 shadow-sm"
                      >
                        <p className="mb-3 text-xs font-semibold text-foreground">Event Analytics</p>
                        <div className="grid grid-cols-4 gap-2">
                          {[
                            { icon: Eye, label: "Views", value: event.rsvpCount },
                            { icon: Share2, label: "Reposts", value: Math.floor(event.rsvpCount * 0.1) },
                            { icon: MessageCircle, label: "Comments", value: Math.floor(event.rsvpCount * 0.05) },
                            { icon: Users, label: "Attending", value: event.goingCount },
                          ].map((stat) => (
                            <div key={stat.label} className="text-center">
                              <stat.icon className="mx-auto mb-1 h-4 w-4 text-primary" />
                              <p className="text-sm font-bold text-foreground">{stat.value}</p>
                              <p className="text-[9px] text-muted-foreground">{stat.label}</p>
                            </div>
                          ))}
                        </div>
                        <button
                          onClick={() => navigate(`/event/${event.id}`)}
                          className="mt-3 w-full rounded-lg bg-muted py-2 text-xs font-medium text-muted-foreground"
                        >
                          View Full Details
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ProfilePage;
