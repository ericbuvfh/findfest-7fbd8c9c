import { Settings, Phone } from "lucide-react";
import { events } from "@/data/events";
import { useNavigate } from "react-router-dom";

const ProfilePage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center justify-between px-4 py-4">
        <h1 className="font-display text-xl font-bold">Profile</h1>
        <div className="flex gap-3">
          <button className="text-green-500">
            <Phone className="h-5 w-5" />
          </button>
          <button className="text-foreground">
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Profile Card */}
      <div className="px-4">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-muted">
            <span className="font-display text-2xl font-bold text-muted-foreground">JD</span>
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-foreground">John Doe</h2>
            <p className="text-sm text-muted-foreground">@johndoe</p>
            <p className="mt-1 text-xs text-muted-foreground">Event enthusiast 🎉</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex gap-1 px-4">
        {["My Events", "Scheduled", "Attended", "Favorites"].map((tab, i) => (
          <button
            key={tab}
            className={`flex-1 rounded-lg py-2 text-[10px] font-medium transition-colors ${
              i === 0
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Events Grid */}
      <div className="mt-4 grid grid-cols-3 gap-2 px-4">
        {events.map((event) => (
          <div
            key={event.id}
            onClick={() => navigate(`/event/${event.id}`)}
            className="cursor-pointer overflow-hidden rounded-lg"
          >
            <img
              src={event.image}
              alt={event.title}
              className="aspect-square w-full object-cover"
            />
            <p className="truncate bg-card px-1 py-1 text-[9px] font-medium text-card-foreground">
              {event.title}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProfilePage;
