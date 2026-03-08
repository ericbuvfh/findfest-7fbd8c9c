import { ArrowLeft, Search, MapPin, Clock, Phone } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { events } from "@/data/events";

const EventDetails = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const event = events.find((e) => e.id === id) || events[0];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header Image */}
      <div className="relative">
        <img src={event.image} alt={event.title} className="h-64 w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
        <div className="absolute left-4 top-4 flex w-[calc(100%-2rem)] items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm"
          >
            <ArrowLeft className="h-5 w-5 text-card-foreground" />
          </button>
          <button className="flex h-9 w-9 items-center justify-center rounded-full bg-card/80 backdrop-blur-sm">
            <Search className="h-5 w-5 text-card-foreground" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 pt-4">
        <h1 className="font-display text-2xl font-bold text-foreground">{event.title}</h1>

        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-3 text-sm">
            <MapPin className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">{event.location}</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Clock className="h-4 w-4 text-primary" />
            <span className="text-muted-foreground">
              {event.date} · {event.time}
            </span>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{event.description}</p>

        <p className="mt-3 text-sm font-medium text-primary">
          RSVP {event.rsvpCount} going
        </p>

        {/* Attend Button */}
        <button className="mt-6 w-full rounded-xl bg-primary py-3.5 font-display text-base font-bold text-primary-foreground shadow-lg transition-all hover:opacity-90 active:scale-[0.98]">
          Attend
        </button>

        {/* WhatsApp Contact */}
        <button className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted">
          <Phone className="h-4 w-4 text-green-500" />
          WhatsApp
        </button>

        {/* Organizer */}
        <div className="mt-6 rounded-xl bg-card p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Organized by</p>
          <p className="font-display font-semibold text-card-foreground">{event.organizer}</p>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;
