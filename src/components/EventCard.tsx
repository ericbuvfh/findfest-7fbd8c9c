import { useNavigate } from "react-router-dom";
import { MapPin, Users, Calendar } from "lucide-react";
import { useMemo } from "react";
import type { Event } from "@/data/events";

interface EventCardProps {
  event: Event;
  compact?: boolean;
}

const getCountdown = (dateStr: string): string | null => {
  try {
    if (!dateStr || dateStr.toLowerCase() === "today") return "Today";
    if (dateStr.toLowerCase() === "tomorrow") return "1d";
    const target = new Date(dateStr);
    if (isNaN(target.getTime())) return null;
    const now = new Date();
    const diff = target.getTime() - now.getTime();
    if (diff < 0) return null;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return "Today";
    if (days === 1) return "1d";
    if (days < 30) return `${days}d`;
    return `${Math.floor(days / 30)}mo`;
  } catch { return null; }
};

const EventCard = ({ event, compact }: EventCardProps) => {
  const navigate = useNavigate();
  const countdown = useMemo(() => getCountdown(event.date), [event.date]);
  const isFree = !event.price || event.price === "Free" || event.price === "free";

  if (compact) {
    return (
      <div
        onClick={() => navigate(`/event/${event.id}`)}
        className="group cursor-pointer overflow-hidden rounded-2xl bg-card shadow-md transition-all duration-300 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
      >
        <div className="relative">
          <img src={event.image} alt={event.title} className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          
          {/* Countdown top-right */}
          {countdown && (
            <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
              {countdown}
            </span>
          )}
          
          {/* Price badge bottom-left */}
          <span className={`absolute bottom-10 left-2 flex h-9 w-9 items-center justify-center rounded-full text-[8px] font-bold text-white shadow-lg ${isFree ? "bg-destructive" : "bg-destructive"}`}>
            {isFree ? "FREE" : event.price.replace("KSh ", "")}
          </span>

          {event.isLive && (
            <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-destructive-foreground shadow-lg">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              Live
            </span>
          )}
          <div className="absolute bottom-2 left-2.5 right-2.5">
            <h3 className="font-display text-sm font-bold leading-tight text-white drop-shadow-md line-clamp-2">{event.title}</h3>
          </div>
        </div>
        <div className="flex items-center justify-between px-3 py-2.5">
          <div className="flex items-center gap-1 text-muted-foreground">
            <Users className="h-3 w-3" />
            <span className="text-[10px] font-medium">{event.goingCount}</span>
          </div>
          <span className="text-[10px] text-muted-foreground">{event.date}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => navigate(`/event/${event.id}`)}
      className="group cursor-pointer overflow-hidden rounded-2xl bg-card shadow-sm transition-all duration-300 hover:shadow-md active:scale-[0.99]"
    >
      <div className="relative">
        <img src={event.image} alt={event.title} className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        
        {countdown && (
          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-sm">
            {countdown}
          </span>
        )}
        
        <span className={`absolute bottom-14 left-3 flex h-10 w-10 items-center justify-center rounded-full text-[9px] font-bold text-white shadow-lg ${isFree ? "bg-destructive" : "bg-destructive"}`}>
          {isFree ? "FREE!" : event.price.replace("KSh ", "")}
        </span>

        {event.isLive && (
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-destructive px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-destructive-foreground shadow-lg">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            Live
          </span>
        )}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="font-display text-base font-bold text-white drop-shadow-md line-clamp-2">{event.title}</h3>
        </div>
      </div>
      <div className="p-4 space-y-2.5">
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-primary" />
            {event.date} · {event.time}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            {event.location}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-muted-foreground">
            <Users className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">{event.goingCount} going</span>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); }}
            className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:shadow-md active:scale-95"
          >
            Attend
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventCard;
