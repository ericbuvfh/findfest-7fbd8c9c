import {
  ArrowLeft, Heart, Bookmark, Share2, MapPin, Clock, Calendar,
  Users, CheckCircle2, X, Mail, Navigation, Trash2, MessageSquare,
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
  const { user, profile } = useAuth();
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

  const handleWhatsApp = () => {
    const text = encodeURIComponent(`Hi! I'm inquiring about your event "${event.title}" on ${event.date}. Can you share more details?`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const handlePurpose = async () => {
    if (!user) { navigate("/auth"); return; }
    setAttendState("confirmed");
    await supabase.from("rsvps").upsert({ event_id: event.id, user_id: user.id, status: "going" }, { onConflict: "event_id,user_id" as any });
    if (event.userId && event.userId !== user.id) {
      await supabase.from("notifications").insert({
        user_id: event.userId, event_id: event.id, type: "rsvp",
        title: "New Attendee!", message: `Someone wants to attend "${event.title}"`,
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
    toast({ title: "Event deleted", description: "This action cannot be undone." });
    navigate("/profile");
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Banner */}
      <div className="relative">
        <img src={event.image} alt={event.title} className="h-72 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
        <div className="absolute left-4 top-4 flex w-[calc(100%-2rem)] items-center justify-between">
          <button onClick={() => navigate(-1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm">
            <ArrowLeft className="h-5 w-5 text-card-foreground" />
          </button>
          <div className="flex gap-2">
            {isOwner && (
              <button onClick={() => setShowDeleteConfirm(true)} className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive/80 backdrop-blur-sm">
                <Trash2 className="h-4 w-4 text-white" />
              </button>
            )}
            <button onClick={handleSave} className="flex h-9 w-9 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm">
              <Bookmark className={`h-4 w-4 ${isSaved ? "fill-primary text-primary" : "text-card-foreground"}`} />
            </button>
            <button onClick={handleShare} className="flex h-9 w-9 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm">
              <Share2 className="h-4 w-4 text-card-foreground" />
            </button>
          </div>
        </div>
        <div className="absolute bottom-4 left-4">
          <span className="rounded-full bg-primary/90 px-3 py-1 text-xs font-semibold text-primary-foreground backdrop-blur-sm">{event.category}</span>
        </div>
      </div>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-xl">
              <h3 className="font-display text-lg font-bold text-foreground">Delete Event?</h3>
              <p className="mt-2 text-sm text-muted-foreground">This action <span className="font-bold text-destructive">cannot be undone</span>.</p>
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
        <div className="mt-2">
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{event.price}</span>
        </div>

        {/* About */}
        <div className="mt-5">
          <h2 className="font-display text-sm font-semibold text-foreground">About This Event</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{event.description}</p>
        </div>

        {/* Event Details Card */}
        <div className="mt-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/30 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Event Details</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Calendar className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Date</p>
                <p className="text-xs font-semibold text-foreground">{event.date}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Clock className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Time</p>
                <p className="text-xs font-semibold text-foreground">{event.time}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <MapPin className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Location</p>
                <p className="text-xs font-semibold text-foreground">{event.location}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Users className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Attendees</p>
                <p className="text-xs font-semibold text-foreground">{event.goingCount} going</p>
              </div>
            </div>
          </div>
        </div>

        {/* Venue & Directions */}
        <div className="mt-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/30">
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
            Open in Maps →
          </button>
        </div>

        {/* Contact Organizer - Two cards */}
        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Contact Organizer</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleWhatsApp}
              className="flex items-center gap-3 rounded-2xl bg-[#25D366]/10 p-4 ring-1 ring-[#25D366]/20 transition-transform active:scale-95"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366]">
                <MessageSquare className="h-5 w-5 text-white" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-foreground">WhatsApp</p>
                <p className="text-[10px] text-muted-foreground">Chat now</p>
              </div>
            </button>
            <button
              onClick={handleEmail}
              className="flex items-center gap-3 rounded-2xl bg-primary/10 p-4 ring-1 ring-primary/20 transition-transform active:scale-95"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary">
                <Mail className="h-5 w-5 text-primary-foreground" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-foreground">Email</p>
                <p className="text-[10px] text-muted-foreground">Send inquiry</p>
              </div>
            </button>
          </div>
        </div>

        {/* Comments */}
        <EventComments eventId={event.id} />

        {/* Like and Attend buttons at bottom of content */}
        <div className="mt-8 mb-4 flex items-center gap-3">
          <button
            onClick={handleLike}
            className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-all active:scale-90 ${isLiked ? "border-destructive bg-destructive/10" : "border-border"}`}
          >
            <Heart className={`h-5 w-5 ${isLiked ? "fill-destructive text-destructive" : "text-muted-foreground"}`} />
          </button>
          <AnimatePresence mode="wait">
            {attendState === "none" ? (
              <motion.button key="purpose" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                onClick={handlePurpose}
                className="flex-1 rounded-2xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg transition-all active:scale-[0.98]"
              >
                Purpose to Attend
              </motion.button>
            ) : (
              <motion.div key="confirmed" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex flex-1 gap-2">
                <div className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent py-3.5">
                  <CheckCircle2 className="h-4 w-4 text-accent-foreground" />
                  <span className="font-display text-sm font-bold text-accent-foreground">Confirmed</span>
                </div>
                <button onClick={handleCancel} className="flex items-center justify-center rounded-2xl border border-destructive/30 px-4 py-3 transition-colors hover:bg-destructive/10">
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
