import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import EventCard from "./EventCard";
import type { Event } from "@/data/events";

interface HorizontalSectionProps {
  title: string;
  icon: React.ReactNode;
  events: Event[];
  linkTo: string;
  linkLabel?: string;
}

const HorizontalEventSection = ({ title, icon, events, linkTo, linkLabel = "See all" }: HorizontalSectionProps) => {
  const navigate = useNavigate();

  if (events.length === 0) return null;

  return (
    <section className="mb-7">
      <div className="mb-3 flex items-center justify-between px-4">
        <div className="flex items-center gap-1.5">
          {icon}
          <h2 className="font-display text-base font-bold text-foreground">{title}</h2>
        </div>
        <button onClick={() => navigate(linkTo)} className="text-[11px] font-medium text-primary">
          {linkLabel}
        </button>
      </div>
      <div className="flex gap-3 overflow-x-auto hide-scrollbar pl-4 pb-1">
        {events.map((event) => (
          <div key={event.id} className="w-44 flex-shrink-0">
            <EventCard event={event} compact />
          </div>
        ))}
        {/* "See all" arrow card */}
        <div
          onClick={() => navigate(linkTo)}
          className="flex w-28 flex-shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-dashed border-border bg-muted/40 transition-all hover:border-primary hover:bg-primary/5 active:scale-95"
          style={{ minHeight: 180 }}
        >
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <ArrowRight className="h-5 w-5 text-primary" />
            </div>
            <span className="text-[11px] font-semibold text-primary">View all</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HorizontalEventSection;
