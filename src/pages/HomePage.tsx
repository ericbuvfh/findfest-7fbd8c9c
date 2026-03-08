import { Menu, Bell, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import EventCard from "@/components/EventCard";
import StoryCircle from "@/components/StoryCircle";
import { events, stories } from "@/data/events";
import logo from "@/assets/findfest-logo.png";

const HomePage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between bg-background/90 px-4 py-3 backdrop-blur-md">
        <button className="text-foreground">
          <Menu className="h-6 w-6" />
        </button>
        <div className="flex items-center gap-2">
          <img src={logo} alt="FindFest" className="h-8 w-8" />
          <span className="font-display text-lg font-bold text-foreground">FindFest</span>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate("/explore")}>
            <Search className="h-5 w-5 text-foreground" />
          </button>
          <button className="relative">
            <Bell className="h-5 w-5 text-foreground" />
            <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-primary" />
          </button>
        </div>
      </header>

      <div className="px-4">
        {/* Event Stories */}
        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Event Stories</h2>
            <span className="text-xs text-muted-foreground">View all</span>
          </div>
          <div className="flex gap-3 overflow-x-auto hide-scrollbar">
            {stories.map((story) => (
              <StoryCircle key={story.id} image={story.image} name={story.name} />
            ))}
          </div>
        </section>

        {/* Happening Tonight */}
        <section className="mb-6">
          <h2 className="mb-3 font-display text-lg font-bold">Tonight</h2>
          <div className="flex gap-3 overflow-x-auto hide-scrollbar">
            {events
              .filter((e) => e.isLive)
              .map((event) => (
                <div key={event.id} className="min-w-[220px]">
                  <EventCard event={event} />
                </div>
              ))}
          </div>
        </section>

        {/* Upcoming */}
        <section className="mb-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Upcoming</h2>
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
              Free
            </span>
          </div>
          <div className="space-y-3">
            {events.map((event) => (
              <div
                key={event.id}
                onClick={() => navigate(`/event/${event.id}`)}
                className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3 shadow-sm transition-transform hover:scale-[1.01]"
              >
                <img
                  src={event.image}
                  alt={event.title}
                  className="h-14 w-14 rounded-lg object-cover"
                />
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-card-foreground">{event.title}</h3>
                  <p className="text-xs text-muted-foreground">{event.location}</p>
                </div>
                <span className="text-lg text-muted-foreground">›</span>
              </div>
            ))}
          </div>
        </section>

        {/* Event Stories Grid */}
        <section className="mb-6">
          <h2 className="mb-3 font-display text-lg font-bold">Event Stories</h2>
          <div className="grid grid-cols-2 gap-3">
            {events.slice(0, 4).map((event) => (
              <EventCard key={event.id} event={event} compact />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default HomePage;
