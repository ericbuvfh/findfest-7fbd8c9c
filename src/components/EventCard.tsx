import { useNavigate } from "react-router-dom";
import { MapPin, Users, Calendar } from "lucide-react";
import type { Event } from "@/data/events";

interface EventCardProps {
  event: Event;
  compact?: boolean;
}

const EventCard = ({ event, compact }: EventCardProps) => {
  const navigate = useNavigate();

  if (compact) {
    return (
      <div
        onClick={() => navigate(`/event/${event.id}`)}
        className="group cursor-pointer overflow-hidden rounded-2xl bg-card shadow-md transition-all duration-300 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]"
      >
        <div className="relative">
          <img
            src={event.image}
            alt={event.title}
            className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          {event.isLive && (
            <span className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-destructive-foreground shadow-lg">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              Live
            </span>
          )}
          <div className="absolute bottom-2 left-2.5 right-2.5">
            <h3 className="font-display text-sm font-bold leading-tight text-white drop-shadow-md line-clamp-2">
              {event.title}
            </h3>
          </div>
        </div>
        <div className="flex items-center justify-between px-3 py-2.5">
          <div className="flex items-center gap-1 text-muted-foreground">
            <Users className="h-3 w-3" />
            <span className="text-[10px] font-medium">{event.goingCount}</span>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
            {event.price}
          </span>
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
        <img
          src={event.image}
          alt={event.title}
          className="h-48 w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
        {event.isLive && (
          <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-destructive px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-destructive-foreground shadow-lg">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
            Live
          </span>
        )}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="font-display text-base font-bold text-white drop-shadow-md line-clamp-2">
            {event.title}
          </h3>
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
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              <span className="text-xs font-medium">{event.goingCount} going</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-accent-foreground">
              {event.price}
            </span>
            <button
              onClick={(e) => { e.stopPropagation(); }}
              className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:shadow-md active:scale-95"
            >
              Attend
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventCard;
