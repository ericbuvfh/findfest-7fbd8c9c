import { Clapperboard } from "lucide-react";
import FeedEventCard from "@/components/FeedEventCard";
import { useEvents } from "@/hooks/useEvents";

/* eslint-disable @typescript-eslint/no-explicit-any */
const VideosPage = () => {
  const { data: dbEvents = [] } = useEvents();
  const videos = (dbEvents as any[])
    .filter((e) => e.video_url)
    .map((e) => ({
      id: e.id,
      title: e.title,
      image: e.image_url || "/placeholder.svg",
      date: e.date,
      time: e.time,
      location: e.location,
      description: e.description || "",
      category: e.category,
      price: e.price || "Free",
      organizer: e.organizer_name || "user",
      ownerId: e.user_id,
      videoUrl: e.video_url,
    }));

  return (
    <main className="min-h-screen bg-background pb-28">
      <header className="flex h-14 items-center gap-2 px-4">
        <Clapperboard className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-extrabold text-foreground">Videos</h1>
      </header>
      {videos.length === 0 ? (
        <p className="mt-16 text-center text-sm text-muted-foreground">No videos yet. Post one with a video link.</p>
      ) : (
        videos.map((v) => <FeedEventCard key={v.id} event={v as any} compactInfo />)
      )}
    </main>
  );
};

export default VideosPage;
