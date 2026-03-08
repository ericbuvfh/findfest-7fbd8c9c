import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Mail,
  Bookmark,
  Share2,
  MapPin,
  Clock,
  Calendar,
  Users,
  CheckCircle2,
  X,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { events } from "@/data/events";

type AttendState = "none" | "liked" | "purposing" | "confirmed";

const EventDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const event = events.find((e) => e.id === id) || events[0];
  const [attendState, setAttendState] = useState<AttendState>("none");
  const [isFavorited, setIsFavorited] = useState(false);

  // Simple countdown (mock: random hours/mins for demo)
  const countdown = useMemo(() => {
    const hours = Math.floor(Math.random() * 48) + 1;
    const mins = Math.floor(Math.random() * 60);
    return hours > 24
      ? `${Math.floor(hours / 24)}d ${hours % 24}h`
      : `${hours}h ${mins}m`;
  }, [id]);

  const handleLike = () => {
    if (attendState === "none") setAttendState("liked");
  };

  const handlePurpose = () => {
    setAttendState("purposing");
    // Simulate a brief loading
    setTimeout(() => setAttendState("confirmed"), 0);
  };

  const handleCancel = () => {
    setAttendState("none");
  };

  const truncatedDesc =
    event.description.length > 500
      ? event.description.slice(0, 500) + "..."
      : event.description;

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Banner Image */}
      <div className="relative">
        <img
          src={event.image}
          alt={event.title}
          className="h-72 w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />

        {/* Top bar */}
        <div className="absolute left-4 top-4 flex w-[calc(100%-2rem)] items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm"
          >
            <ArrowLeft className="h-5 w-5 text-card-foreground" />
          </button>
          {/* Countdown */}
          <div className="rounded-full bg-card/80 px-3 py-1.5 backdrop-blur-sm">
            <span className="text-[11px] font-bold text-primary">
              ⏱ {countdown}
            </span>
          </div>
        </div>

        {/* Category badge on banner */}
        <div className="absolute bottom-4 left-4">
          <span className="rounded-full bg-primary/90 px-3 py-1 text-xs font-semibold text-primary-foreground backdrop-blur-sm">
            {event.category}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 pt-4">
        <h1 className="font-display text-2xl font-bold text-foreground">
          {event.title}
        </h1>

        {/* Event meta */}
        <div className="mt-3 space-y-2">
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
            <span className="text-muted-foreground">
              {event.goingCount} going · {event.rsvpCount} interested
            </span>
          </div>
        </div>

        {/* Description */}
        <div className="mt-4">
          <h2 className="font-display text-sm font-semibold text-foreground">About</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {truncatedDesc}
          </p>
        </div>

        {/* Price */}
        <div className="mt-4 flex items-center gap-2">
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            {event.price}
          </span>
        </div>

        {/* Action buttons row */}
        <div className="mt-5 flex items-center justify-between rounded-xl bg-card p-3 shadow-sm">
          {/* Like */}
          <button
            onClick={handleLike}
            className="flex flex-col items-center gap-1"
          >
            <Heart
              className={`h-6 w-6 transition-colors ${
                attendState !== "none"
                  ? "fill-destructive text-destructive"
                  : "text-muted-foreground"
              }`}
            />
            <span className="text-[10px] text-muted-foreground">Like</span>
          </button>

          {/* Comment */}
          <button className="flex flex-col items-center gap-1">
            <MessageCircle className="h-6 w-6 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground">Comment</span>
          </button>

          {/* Email organizer */}
          <button className="flex flex-col items-center gap-1">
            <Mail className="h-6 w-6 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground">Email</span>
          </button>

          {/* Favorite / Bookmark */}
          <button
            onClick={() => setIsFavorited(!isFavorited)}
            className="flex flex-col items-center gap-1"
          >
            <Bookmark
              className={`h-6 w-6 transition-colors ${
                isFavorited
                  ? "fill-primary text-primary"
                  : "text-muted-foreground"
              }`}
            />
            <span className="text-[10px] text-muted-foreground">Save</span>
          </button>

          {/* Share / Repost */}
          <button className="flex flex-col items-center gap-1">
            <Share2 className="h-6 w-6 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground">Share</span>
          </button>
        </div>

        {/* Organizer */}
        <div className="mt-5 rounded-xl bg-card p-4 shadow-sm">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Organized by
          </p>
          <p className="mt-1 font-display font-semibold text-card-foreground">
            {event.organizer}
          </p>
        </div>

        {/* Date & Time summary at end */}
        <div className="mt-5 rounded-xl border border-border p-4">
          <p className="text-xs font-semibold text-foreground">Event Date & Time</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {event.date} · Starts at {event.time}
          </p>
        </div>
      </div>

      {/* Sticky bottom CTA */}
      <div className="fixed bottom-16 left-0 right-0 z-50 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-lg">
        <div className="mx-auto max-w-md">
          <AnimatePresence mode="wait">
            {attendState === "none" && (
              <motion.button
                key="like-first"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onClick={handleLike}
                className="w-full rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg transition-all active:scale-[0.98]"
              >
                ♥ Like This Event
              </motion.button>
            )}

            {attendState === "liked" && (
              <motion.button
                key="purpose"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                onClick={handlePurpose}
                className="w-full rounded-xl bg-secondary py-3.5 font-display text-sm font-bold text-secondary-foreground shadow-lg transition-all active:scale-[0.98]"
              >
                Purpose to Attend
              </motion.button>
            )}

            {attendState === "confirmed" && (
              <motion.div
                key="confirmed"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="flex gap-2"
              >
                <div className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent py-3.5">
                  <CheckCircle2 className="h-4 w-4 text-accent-foreground" />
                  <span className="font-display text-sm font-bold text-accent-foreground">
                    Attendance Confirmed
                  </span>
                </div>
                <button
                  onClick={handleCancel}
                  className="flex items-center justify-center rounded-xl border border-destructive/30 px-4 py-3.5 transition-colors hover:bg-destructive/10"
                >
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
