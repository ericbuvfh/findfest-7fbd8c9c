import { Search, MapPin } from "lucide-react";
import { events } from "@/data/events";
import { useNavigate } from "react-router-dom";

const MapView = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Map placeholder */}
      <div className="relative h-72 gradient-teal">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <MapPin className="mx-auto mb-2 h-12 w-12 text-primary" />
            <p className="font-display text-lg font-bold text-secondary-foreground">Map View</p>
            <p className="text-sm text-secondary-foreground/70">Events near you</p>
          </div>
        </div>

        {/* Fake pins */}
        {[
          { top: "20%", left: "30%" },
          { top: "40%", left: "60%" },
          { top: "55%", left: "25%" },
          { top: "35%", left: "75%" },
          { top: "65%", left: "50%" },
        ].map((pos, i) => (
          <div
            key={i}
            className="absolute"
            style={{ top: pos.top, left: pos.left }}
          >
            <MapPin className="h-6 w-6 text-primary drop-shadow-lg" />
          </div>
        ))}

        {/* Search */}
        <div className="absolute right-4 top-4">
          <button className="flex h-10 w-10 items-center justify-center rounded-full bg-card/80 shadow-md backdrop-blur-sm">
            <Search className="h-5 w-5 text-card-foreground" />
          </button>
        </div>
      </div>

      {/* Event List */}
      <div className="px-4 pt-4">
        <h2 className="mb-3 font-display text-lg font-bold">Events Nearby</h2>
        <div className="space-y-3">
          {events.map((event) => (
            <div
              key={event.id}
              onClick={() => navigate(`/event/${event.id}`)}
              className="flex cursor-pointer gap-3 rounded-xl bg-card p-3 shadow-sm"
            >
              <img
                src={event.image}
                alt={event.title}
                className="h-20 w-28 rounded-lg object-cover"
              />
              <div className="flex-1">
                <h3 className="font-display text-sm font-bold text-card-foreground">{event.title}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">{event.date}</p>
                <p className="text-xs text-muted-foreground">{event.location}</p>
                <div className="mt-2 flex items-center gap-2">
                  <button className="rounded-full bg-primary px-3 py-1 text-[10px] font-semibold text-primary-foreground">
                    Attend
                  </button>
                  <span className="text-[10px] text-muted-foreground">RSVP</span>
                  <span className="text-[10px] text-muted-foreground">Going</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MapView;
