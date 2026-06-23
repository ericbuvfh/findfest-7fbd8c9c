interface YouTubeEmbedProps {
  url: string;
  className?: string;
  autoplay?: boolean;
  muted?: boolean;
}

/** Extracts the YouTube video id from any common URL form. */
export const getYouTubeId = (url: string): string | null => {
  if (!url) return null;
  const patterns = [
    /youtube\.com\/watch\?v=([A-Za-z0-9_-]{6,})/,
    /youtu\.be\/([A-Za-z0-9_-]{6,})/,
    /youtube\.com\/embed\/([A-Za-z0-9_-]{6,})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{6,})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
};

export const isYouTubeUrl = (u: string) => !!getYouTubeId(u);

/**
 * Renders a YouTube video using the official iframe player. Reliable autoplay
 * (when muted) and plays inline on mobile.
 */
const YouTubeEmbed = ({ url, className = "", autoplay = true, muted = true }: YouTubeEmbedProps) => {
  const id = getYouTubeId(url);
  if (!id) return null;
  const params = new URLSearchParams({
    autoplay: autoplay ? "1" : "0",
    mute: muted ? "1" : "0",
    playsinline: "1",
    rel: "0",
    modestbranding: "1",
    loop: "1",
    playlist: id,
  });
  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      <iframe
        src={`https://www.youtube.com/embed/${id}?${params.toString()}`}
        title="YouTube video"
        className="absolute inset-0 h-full w-full"
        frameBorder={0}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
};

export default YouTubeEmbed;