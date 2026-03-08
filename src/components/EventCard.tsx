import { useNavigate } from "react-router-dom";
import type { Event } from "@/data/events";

interface EventCardProps {
  event: Event;
  compact?: boolean;
}

const EventCard = ({ event, compact }: EventCardProps) => {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/event/${event.id}`)}
      className="cursor-pointer overflow-hidden rounded-xl bg-card shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]"
    >
      <div className="relative">
        <img
          src={event.image}
          alt={event.title}
          className={`w-full object-cover ${compact ? "h-32" : "h-44"}`}
        />
        {event.isLive && (
          <span className="absolute left-2 top-2 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold text-destructive-foreground">
            LIVE
          </span>
        )}
      </div>
      <div className="p-3">
        <h3 className="font-display text-sm font-bold leading-tight text-card-foreground">
          {event.title}
        </h3>
        {!compact && (
          <>
            <p className="mt-1 text-xs text-muted-foreground">{event.date}</p>
            <p className="text-xs text-muted-foreground">{event.location}</p>
          </>
        )}
        <div className="mt-2 flex items-center gap-2">
          <button className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:opacity-90">
            Attend
          </button>
          {!compact && (
            <>
              <span className="text-[10px] text-muted-foreground">RSVP</span>
              <span className="text-[10px] text-muted-foreground">Going</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventCard;
