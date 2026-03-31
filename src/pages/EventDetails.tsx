import {
  ArrowLeft, Heart, Bookmark, Share2, MapPin, Clock, Calendar,
  Users, CheckCircle2, X, Mail, Navigation, Trash2,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useEvent } from "@/hooks/useEvents";
import { events as mockEvents } from "@/data/events";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import EventComments from "@/components/EventComments";

type AttendState = "none" | "confirmed";

const EventDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: dbEvent, isLoading } = useEvent(id || "");
  const [attendState, setAttendState] = useState<AttendState>("none");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { data: favorites = [] } = useFavorites();
  const toggleFav = useToggleFavorite();

  const mockEvent = mockEvents.find((e) => e.id === id);

  const event = dbEvent
    ? {
        id: dbEvent.id,
        title: dbEvent.title,
        image: dbEvent.image_url || mockEvents[0].image,
        date: dbEvent.date,
        time: dbEvent.time,
        location: dbEvent.location,
        description: dbEvent.description || "",
        category: dbEvent.category,
        price: dbEvent.price || "Free",
        rsvpCount: (dbEvent.going_count ?? 0) + (dbEvent.interested_count ?? 0),
        goingCount: dbEvent.going_count ?? 0,
        organizer: dbEvent.organizer_name || "Organizer",
        organizerAvatar: dbEvent.organizer_avatar || null,
        venueDescription: (dbEvent as any).venue_description || "",
        organizerEmail: (dbEvent as any).organizer_email || "",
        userId: dbEvent.user_id,
      }
    : mockEvent
    ? { ...mockEvent, organizerAvatar: null, venueDescription: "", organizerEmail: "", userId: "" }
    : null;

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-background gap-3">
        <p className="text-muted-foreground">Event not found</p>
        <button onClick={() => navigate("/")} className="text-primary text-sm font-semibold">Go Home</button>
      </div>
    );
  }

  const isOwner = user?.id === event.userId;
  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");
  const isLiked = favorites.some((f) => f.event_id === event.id && f.type === "liked");

  const handleLike = () => {
    if (!user) { navigate("/auth"); return; }
    toggleFav.mutate({ eventId: event.id, type: "liked" });
  };

  const handleSave = () => {
    if (!user) { navigate("/auth"); return; }
    toggleFav.mutate({ eventId: event.id, type: "saved" });
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/event/${event.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: event.title, text: `Check out ${event.title} on FindFest!`, url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied!" });
    }
  };

  const handleEmail = () => {
    const to = event.organizerEmail || "";
    const subject = encodeURIComponent(`Inquiry about: ${event.title}`);
    const body = encodeURIComponent(`Hi ${event.organizer},\n\nI'm interested in your event "${event.title}" on ${event.date}.\n\nPlease share more details.\n\nThank you!`);
    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
  };

  const handlePurpose = async () => {
    if (!user) { navigate("/auth"); return; }
    setAttendState("confirmed");
    // Create RSVP
    await supabase.from("rsvps").upsert({ event_id: event.id, user_id: user.id, status: "going" }, { onConflict: "event_id,user_id" as any });
    // Notify organizer
    if (event.userId && event.userId !== user.id) {
      await supabase.from("notifications").insert({
        user_id: event.userId,
        event_id: event.id,
        type: "rsvp",
        title: "New Attendee!",
        message: `Someone wants to attend "${event.title}"`,
      });
    }
    queryClient.invalidateQueries({ queryKey: ["event", id] });
    toast({ title: "You're attending!", description: "The organizer has been notified." });
  };

  const handleCancel = async () => {
    setAttendState("none");
    if (user) {
      await supabase.from("rsvps").delete().eq("event_id", event.id).eq("user_id", user.id);
    }
  };

  const handleDelete = async () => {
    await supabase.from("events").delete().eq("id", event.id);
    queryClient.invalidateQueries({ queryKey: ["events"] });
    queryClient.invalidateQueries({ queryKey: ["my-events"] });
    toast({ title: "Event deleted", description: "This action cannot be undone." });
    navigate("/profile");
  };

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Banner */}
      <div className="relative">
        <img src={event.image} alt={event.title} className="h-72 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
        <div className="absolute left-4 top-4 flex w-[calc(100%-2rem)] items-center justify-between">
          <button onClick={() => navigate(-1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm">
            <ArrowLeft className="h-5 w-5 text-card-foreground" />
          </button>
          {isOwner && (
            <button onClick={() => setShowDeleteConfirm(true)} className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive/80 backdrop-blur-sm">
              <Trash2 className="h-4 w-4 text-white" />
            </button>
          )}
        </div>
        <div className="absolute bottom-4 left-4">
          <span className="rounded-full bg-primary/90 px-3 py-1 text-xs font-semibold text-primary-foreground backdrop-blur-sm">{event.category}</span>
        </div>
        <div className="absolute right-4 top-4 flex gap-2">
          <button onClick={handleSave} className="flex h-9 w-9 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm">
            <Bookmark className={`h-4 w-4 ${isSaved ? "fill-primary text-primary" : "text-card-foreground"}`} />
          </button>
          <button onClick={handleShare} className="flex h-9 w-9 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm">
            <Share2 className="h-4 w-4 text-card-foreground" />
          </button>
        </div>
      </div>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-xl">
              <h3 className="font-display text-lg font-bold text-foreground">Delete Event?</h3>
              <p className="mt-2 text-sm text-muted-foreground">This action <span className="font-bold text-destructive">cannot be undone</span>. Your event will be permanently removed along with all RSVPs and comments.</p>
              <div className="mt-4 flex gap-3">
                <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 rounded-xl border border-border py-2.5 text-sm font-medium text-foreground">Cancel</button>
                <button onClick={handleDelete} className="flex-1 rounded-xl bg-destructive py-2.5 text-sm font-bold text-destructive-foreground">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content */}
      <div className="px-4 pt-4">
        <h1 className="font-display text-2xl font-bold text-foreground">{event.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">By {event.organizer}</p>
        <div className="mt-3">
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{event.price}</span>
        </div>

        {/* About */}
        <div className="mt-5">
          <h2 className="font-display text-sm font-semibold text-foreground">About This Event</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{event.description}</p>
        </div>

        {/* Venue & Directions */}
        <div className="mt-5 rounded-xl bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Navigation className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-card-foreground">Venue & Directions</h3>
          </div>
          <p className="text-sm text-muted-foreground">{event.location}</p>
          {event.venueDescription && <p className="mt-1 text-xs text-muted-foreground/80">{event.venueDescription}</p>}
          <button
            onClick={() => window.open(`https://www.google.com/maps/search/${encodeURIComponent(event.location)}`, "_blank")}
            className="mt-2 text-xs font-medium text-primary"
          >
            Open in Google Maps →
          </button>
        </div>

        {/* Event Details */}
        <div className="mt-5 rounded-xl border border-border p-4 space-y-3">
          <h3 className="text-xs font-semibold text-foreground">Event Details</h3>
          <div className="flex items-center gap-3 text-sm">
            <Calendar className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">{event.date}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Clock className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">Starts at {event.time}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <MapPin className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">{event.location}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Users className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">{event.goingCount} going · {event.rsvpCount} interested</span>
          </div>
        </div>

        {/* Organizer */}
        <div className="mt-5 rounded-xl bg-card p-4 shadow-sm">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Organized by</p>
          <p className="mt-1 font-display font-semibold text-card-foreground">{event.organizer}</p>
          <button onClick={handleEmail} className="mt-2 flex items-center gap-1.5 text-xs font-medium text-primary">
            <Mail className="h-3.5 w-3.5" /> Contact Organizer
          </button>
        </div>

        {/* Comments */}
        <EventComments eventId={event.id} />
      </div>

      {/* Sticky bottom CTA */}
      <div className="fixed bottom-16 left-0 right-0 z-50 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-lg">
        <div className="mx-auto max-w-md flex items-center gap-3">
          <button onClick={handleLike} className="flex h-11 w-11 items-center justify-center rounded-xl border border-border transition-transform active:scale-90">
            <Heart className={`h-5 w-5 ${isLiked ? "fill-destructive text-destructive" : "text-muted-foreground"}`} />
          </button>
          <AnimatePresence mode="wait">
            {attendState === "none" && (
              <motion.button key="purpose" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                onClick={handlePurpose}
                className="flex-1 rounded-xl bg-primary py-3 font-display text-sm font-bold text-primary-foreground shadow-lg transition-all active:scale-[0.98]"
              >
                Purpose to Attend
              </motion.button>
            )}
            {attendState === "confirmed" && (
              <motion.div key="confirmed" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex flex-1 gap-2">
                <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent py-3">
                  <CheckCircle2 className="h-4 w-4 text-accent-foreground" />
                  <span className="font-display text-sm font-bold text-accent-foreground">Confirmed</span>
                </div>
                <button onClick={handleCancel} className="flex items-center justify-center rounded-xl border border-destructive/30 px-4 py-3 transition-colors hover:bg-destructive/10">
                  <X className="h-4 w-4 text-destructive" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;
