import { useEffect, useState } from "react";

interface SlideshowFrame {
  url: string;
}

interface SlideshowPlayerProps {
  frames: SlideshowFrame[];
  /** Seconds per frame */
  duration?: number;
  className?: string;
  /** When false, slideshow pauses (e.g., card scrolled off-screen) */
  playing?: boolean;
}

/**
 * Lightweight image-based slideshow that mimics a video.
 * 16:9, autoplays via interval, ken-burns zoom on each frame.
 * No real encoding — frames are stored in events.slideshow_data JSONB.
 */
const SlideshowPlayer = ({ frames, duration = 3, className = "", playing = true }: SlideshowPlayerProps) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % frames.length);
    }, duration * 1000);
    return () => clearInterval(t);
  }, [playing, frames.length, duration]);

  if (frames.length === 0) return null;

  return (
    <div className={`absolute inset-0 h-full w-full overflow-hidden bg-black ${className}`}>
      {frames.map((f, i) => (
        <img
          key={`${f.url}-${i}`}
          src={f.url}
          alt=""
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            i === index ? "opacity-100 animate-[kenburns_6s_ease-in-out_infinite]" : "opacity-0"
          }`}
          loading="lazy"
        />
      ))}

      {/* Frame indicator dots */}
      {frames.length > 1 && (
        <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 gap-1">
          {frames.map((_, i) => (
            <span
              key={i}
              className={`h-1 rounded-full transition-all ${
                i === index ? "w-4 bg-white" : "w-1 bg-white/50"
              }`}
            />
          ))}
        </div>
      )}

      <style>{`
        @keyframes kenburns {
          0% { transform: scale(1) translate(0, 0); }
          50% { transform: scale(1.08) translate(-1%, -1%); }
          100% { transform: scale(1) translate(0, 0); }
        }
      `}</style>
    </div>
  );
};

export default SlideshowPlayer;