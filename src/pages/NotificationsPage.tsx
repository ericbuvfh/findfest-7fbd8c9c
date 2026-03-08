import { ArrowLeft, Bell, Pin, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useNotifications, useUpdateNotification, useDeleteNotification } from "@/hooks/useNotifications";
import { events } from "@/data/events";

type NotiTab = "all" | "accepted" | "invited";

// Fallback mock notifications for guests
const mockNotifications = [
  { id: "n1", type: "new-event", title: "New event near you", message: "Coastal Vibes Music Fest is happening in Mombasa today!", eventId: "1", image: events[0]?.image || "", time: "2m ago", read: false, pinned: false },
  { id: "n2", type: "invited", title: "You're invited!", message: "John invited you to Beach Party Bonanza", eventId: "2", image: events[1]?.image || "", time: "1h ago", read: false, pinned: false },
  { id: "n3", type: "accepted", title: "Attendance confirmed", message: "You confirmed attendance for Summer Jam 2025", eventId: "3", image: events[2]?.image || "", time: "3h ago", read: true, pinned: false },
];

const NotificationsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: dbNotifications = [] } = useNotifications(user?.id);
  const updateNotification = useUpdateNotification();
  const deleteNotification = useDeleteNotification();
  const [activeTab, setActiveTab] = useState<NotiTab>("all");
  const [localNotifications, setLocalNotifications] = useState(mockNotifications);

  const isGuest = !user;

  // Use DB notifications if logged in, mock otherwise
  const notifications = isGuest
    ? localNotifications
    : dbNotifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        eventId: n.event_id || "",
        image: "",
        time: new Date(n.created_at).toLocaleDateString(),
        read: n.is_read,
        pinned: n.is_pinned,
      }));

  const filtered = notifications.filter((n) => {
    if (activeTab === "accepted") return n.type === "accepted" || n.type === "rsvp";
    if (activeTab === "invited") return n.type === "invited" || n.type === "invite";
    return true;
  });

  const sorted = [...filtered].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  const togglePin = (id: string) => {
    if (isGuest) {
      setLocalNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
    } else {
      const n = dbNotifications.find((x) => x.id === id);
      if (n) updateNotification.mutate({ id, updates: { is_pinned: !n.is_pinned } });
    }
  };

  const handleDelete = (id: string) => {
    if (isGuest) {
      setLocalNotifications((prev) => prev.filter((n) => n.id !== id));
    } else {
      deleteNotification.mutate(id);
    }
  };

  const markRead = (id: string) => {
    if (isGuest) {
      setLocalNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } else {
      updateNotification.mutate({ id, updates: { is_read: true } });
    }
  };

  const tabs: { key: NotiTab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "accepted", label: "Accepted" },
    { key: "invited", label: "Invited" },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="font-display text-xl font-bold">Notifications</h1>
        <div className="ml-auto">
          <Bell className="h-5 w-5 text-primary" />
        </div>
      </header>

      <div className="flex gap-1 px-4">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 rounded-lg py-2 text-xs font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {tab.label}
            {tab.key === "all" && (
              <span className="ml-1 text-[10px]">
                ({notifications.filter((n) => !n.read).length})
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2 px-4">
        <AnimatePresence>
          {sorted.map((n, i) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10, height: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => { markRead(n.id); if (n.eventId) navigate(`/event/${n.eventId}`); }}
              className={`relative flex cursor-pointer gap-3 rounded-xl p-3 shadow-sm transition-all active:scale-[0.99] ${
                n.read ? "bg-card" : "bg-accent/50"
              } ${n.pinned ? "border border-primary/20" : ""}`}
            >
              {n.pinned && <Pin className="absolute right-2 top-2 h-3 w-3 text-primary" />}
              {n.image && <img src={n.image} alt="" className="h-12 w-12 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                <p className={`text-xs font-semibold ${n.read ? "text-card-foreground" : "text-foreground"}`}>{n.title}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{n.message}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{n.time}</p>
              </div>
              <div className="flex flex-col gap-1" onClick={(e) => e.stopPropagation()}>
                <button onClick={() => togglePin(n.id)} className="rounded p-1 hover:bg-muted">
                  <Pin className={`h-3 w-3 ${n.pinned ? "text-primary" : "text-muted-foreground"}`} />
                </button>
                <button onClick={() => handleDelete(n.id)} className="rounded p-1 hover:bg-destructive/10">
                  <Trash2 className="h-3 w-3 text-muted-foreground" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {sorted.length === 0 && (
          <div className="py-12 text-center">
            <Bell className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">No notifications yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
