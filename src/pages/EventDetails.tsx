import {
  ArrowLeft, Bookmark, Share2, MapPin, Clock, Calendar,
  Users, CheckCircle2, X, Mail, Navigation, Trash2, MessageSquare, Ticket, Heart, PlayCircle,
} from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";
import EventMedia from "@/components/EventMedia";
import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useEvent } from "@/hooks/useEvents";
import { events as mockEvents } from "@/data/events";
import { useAuth } from "@/contexts/AuthContext";
import { useFavorites, useToggleFavorite } from "@/hooks/useFavorites";
import { useMyLikes, useToggleLike } from "@/hooks/useLikes";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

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
  const { data: myLikes } = useMyLikes();
  const toggleLike = useToggleLike();

  const mockEvent = mockEvents.find((e) => e.id === id);

  const event = dbEvent
    ? {
        id: dbEvent.id, title: dbEvent.title,
        image: dbEvent.image_url || mockEvents[0].image,
        date: dbEvent.date, time: dbEvent.time, location: dbEvent.location,
        description: dbEvent.description || "", category: dbEvent.category,
        price: dbEvent.price || "Free",
        rsvpCount: (dbEvent.going_count ?? 0) + (dbEvent.interested_count ?? 0),
        goingCount: dbEvent.going_count ?? 0,
        likesCount: dbEvent.likes_count ?? 0,
        organizer: dbEvent.organizer_name || "Organizer",
        organizerAvatar: dbEvent.organizer_avatar || null,
        organizerVerified: (dbEvent as any).organizer_verified || false,
        videoFile: (dbEvent as any).video_file || null,
        slideshowData: (dbEvent as any).slideshow_data || null,
        promoVideoUrl: (dbEvent as any).promo_video_url || "",
        ticketLink: (dbEvent as any).ticket_link || "",
        whatsappLink: (dbEvent as any).whatsapp_link || "",
        latitude: (dbEvent as any).latitude || null,
        longitude: (dbEvent as any).longitude || null,
        venueDescription: (dbEvent as any).venue_description || "",
        organizerEmail: (dbEvent as any).organizer_email || "",
        userId: dbEvent.user_id,
      }
    : mockEvent
    ? { ...mockEvent, likesCount: 0, organizerAvatar: null, organizerVerified: false, videoFile: null, slideshowData: null, promoVideoUrl: "", ticketLink: "", whatsappLink: "", latitude: null, longitude: null, venueDescription: "", organizerEmail: "", userId: "" }
    : null;

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center bg-background"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;
  }

  if (!event) {
    return <div className="flex h-screen flex-col items-center justify-center bg-background gap-3"><p className="text-muted-foreground">Event not found</p><button onClick={() => navigate("/")} className="text-primary text-sm font-semibold">Go Home</button></div>;
  }

  const isOwner = user?.id === event.userId;
  const isSaved = favorites.some((f) => f.event_id === event.id && f.type === "saved");
  const isLiked = !!myLikes?.has(event.id);
  const isFree = !event.price || event.price === "Free" || event.price === "free";

  const handleSave = () => { if (!user) { navigate("/auth"); return; } toggleFav.mutate({ eventId: event.id, type: "saved" }); };
  const handleLike = () => { if (!user) { navigate("/auth"); return; } toggleLike.mutate(event.id); };

  const handleShare = async () => {
    const url = `${window.location.origin}/event/${event.id}`;
    if (navigator.share) { try { await navigator.share({ title: event.title, text: `Check out ${event.title} on FindFest!`, url }); } catch {} }
    else { await navigator.clipboard.writeText(url); toast({ title: "Link copied!" }); }
  };

  const handleEmail = () => {
    const to = event.organizerEmail || "";
    const subject = encodeURIComponent(`Inquiry about: ${event.title}`);
    const body = encodeURIComponent(`Hi ${event.organizer},\n\nI'm interested in your event "${event.title}" on ${event.date}.\n\nPlease share more details.\n\nThank you!`);
    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
  };

  const handleWhatsApp = () => {
    if (event.whatsappLink) {
      window.open(event.whatsappLink, "_blank");
      return;
    }
    const text = encodeURIComponent(`Hi! I'm inquiring about your event "${event.title}" on ${event.date}. Can you share more details?`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const handlePurpose = async () => {
    if (!user) { navigate("/auth"); return; }
    setAttendState("confirmed");
    await supabase.from("rsvps").upsert({ event_id: event.id, user_id: user.id, status: "going" }, { onConflict: "event_id,user_id" as any });
    if (event.userId && event.userId !== user.id) {
      await supabase.rpc("notify_event_owner" as any, {
        _event_id: event.id,
        _type: "rsvp",
        _title: "New Attendee!",
        _message: `Someone wants to attend "${event.title}"`,
      });
    }
    queryClient.invalidateQueries({ queryKey: ["event", id] });
    toast({ title: "You're attending!", description: "The organizer has been notified." });
  };

  const handleCancel = async () => {
    setAttendState("none");
    if (user) { await supabase.from("rsvps").delete().eq("event_id", event.id).eq("user_id", user.id); }
  };

  const handleDelete = async () => {
    await supabase.from("events").delete().eq("id", event.id);
    queryClient.invalidateQueries({ queryKey: ["events"] });
    toast({ title: "Event deleted" });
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
          </div>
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
        {/* Organizer row */}
        <div className="flex items-center gap-3 mb-4">
          <Avatar className="h-11 w-11 ring-2 ring-primary/20">
            {event.organizerAvatar && <AvatarImage src={event.organizerAvatar} />}
            <AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">{(event.organizer || "O")[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1">
              <p className="text-sm font-bold text-foreground">{event.organizer}</p>
              <VerifiedBadge className="h-4 w-4" show={!!event.organizerVerified} />
            </div>
            <p className="text-[11px] text-muted-foreground">{event.category}</p>
          </div>
        </div>

        <h1 className="font-display text-2xl font-bold text-foreground">{event.title}</h1>

        {/* Price & Category */}
        <div className="mt-3 flex items-center gap-2">
          <span className={`rounded-lg px-3 py-1.5 text-sm font-bold ${isFree ? "bg-accent text-accent-foreground" : "bg-destructive text-white"}`}>
            {isFree ? "FREE" : event.price}
          </span>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">{event.category}</span>
        </div>

        {/* Event media (uploaded video / slideshow) */}
        {(event.videoFile || (event.slideshowData?.frames?.length ?? 0) > 0) && (
          <div className="mt-5 overflow-hidden rounded-2xl shadow-md">
            <EventMedia
              videoFile={event.videoFile}
              slideshowData={event.slideshowData}
              imageUrl={event.image}
              title={event.title}
              autoplayInView
            />
          </div>
        )}

        {/* Promotional video — external redirect only, never embedded */}
        {event.promoVideoUrl && (
          <a
            href={event.promoVideoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center gap-3 rounded-xl bg-card p-3 ring-1 ring-border/40 transition-transform active:scale-[0.99]"
          >
            <PlayCircle className="h-6 w-6 text-primary" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-foreground">Watch promo video</p>
              <p className="truncate text-[11px] text-muted-foreground">Opens in new tab</p>
            </div>
          </a>
        )}

        {/* About */}
        <div className="mt-5">
          <h2 className="font-display text-sm font-semibold text-foreground">About This Event</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{event.description}</p>
        </div>

        {/* Event Details Card */}
        <div className="mt-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/30 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Event Details</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Calendar, label: "Date", value: event.date },
              { icon: Clock, label: "Time", value: event.time },
              { icon: MapPin, label: "Location", value: event.location },
              { icon: Users, label: "Attendees", value: `${event.goingCount} going` },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                  <item.icon className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">{item.label}</p>
                  <p className="text-xs font-semibold text-foreground">{item.value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Venue */}
        <div className="mt-5 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/30">
          <div className="flex items-center gap-2 mb-2">
            <Navigation className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold text-card-foreground">Venue & Directions</h3>
          </div>
          <p className="text-sm text-muted-foreground">{event.location}</p>
          {event.venueDescription && <p className="mt-1 text-xs text-muted-foreground/80">{event.venueDescription}</p>}
          <button onClick={() => {
            const url = (event.latitude != null && event.longitude != null)
              ? `https://www.google.com/maps/search/?api=1&query=${event.latitude},${event.longitude}`
              : `https://www.google.com/maps/search/${encodeURIComponent(event.location)}`;
            window.open(url, "_blank");
          }} className="mt-2 text-xs font-medium text-primary">Open in Maps →</button>
        </div>

        {/* Contact Organizer */}
        <div className="mt-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Contact Organizer</h3>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={handleWhatsApp} className="flex items-center gap-3 rounded-2xl bg-[#25D366]/10 p-4 ring-1 ring-[#25D366]/20 transition-transform active:scale-95">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#25D366]"><MessageSquare className="h-5 w-5 text-white" /></div>
              <div className="text-left"><p className="text-xs font-bold text-foreground">WhatsApp</p><p className="text-[10px] text-muted-foreground">Chat now</p></div>
            </button>
            <button onClick={handleEmail} className="flex items-center gap-3 rounded-2xl bg-primary/10 p-4 ring-1 ring-primary/20 transition-transform active:scale-95">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary"><Mail className="h-5 w-5 text-primary-foreground" /></div>
              <div className="text-left"><p className="text-xs font-bold text-foreground">Email</p><p className="text-[10px] text-muted-foreground">Send inquiry</p></div>
            </button>
          </div>
        </div>

        {/* Get Ticket — only when ticketLink exists OR (paid event and built-in flow) */}
        {event.ticketLink ? (
          <a
            href={event.ticketLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-4 font-display text-base font-bold text-primary-foreground shadow-lg transition-transform active:scale-[0.98]"
          >
            <Ticket className="h-5 w-5" />
            Get Tickets
          </a>
        ) : null}

        {/* Join WhatsApp */}
        {event.whatsappLink && (
          <a
            href={event.whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-3.5 font-display text-sm font-bold text-white shadow-lg transition-transform active:scale-[0.98]"
          >
            <MessageSquare className="h-4 w-4" />
            Join WhatsApp
          </a>
        )}

        {/* Save, Share, Attend buttons */}
        <div className="mt-6 mb-4 space-y-3">
          <div className="flex items-center gap-3">
            <button onClick={handleLike} className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-all active:scale-90 ${isLiked ? "border-destructive bg-destructive/10" : "border-border"}`}>
              <Heart className={`h-5 w-5 ${isLiked ? "fill-destructive text-destructive" : "text-muted-foreground"}`} />
            </button>
            <button onClick={handleSave} className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-all active:scale-90 ${isSaved ? "border-primary bg-primary/10" : "border-border"}`}>
              <Bookmark className={`h-5 w-5 ${isSaved ? "fill-primary text-primary" : "text-muted-foreground"}`} />
            </button>
            <button onClick={handleShare} className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-border transition-all active:scale-90">
              <Share2 className="h-5 w-5 text-muted-foreground" />
            </button>
            <span className="ml-auto text-xs text-muted-foreground">{event.likesCount ?? 0} likes</span>
          </div>

          <AnimatePresence mode="wait">
            {attendState === "none" ? (
              <motion.button key="purpose" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                onClick={handlePurpose}
                className="w-full rounded-2xl bg-secondary py-3.5 font-display text-sm font-bold text-secondary-foreground shadow-lg transition-all active:scale-[0.98]"
              >
                Purpose to Attend
              </motion.button>
            ) : (
              <motion.div key="confirmed" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="flex gap-2">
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
