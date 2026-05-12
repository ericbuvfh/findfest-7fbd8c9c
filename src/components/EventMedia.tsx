import { useEffect, useRef, useState } from "react";
import SlideshowPlayer from "./SlideshowPlayer";
import SmartVideo from "./SmartVideo";

interface EventMediaProps {
  videoFile?: string | null;
  slideshowData?: { frames?: { url: string }[]; duration?: number } | null;
  imageUrl?: string | null;
  title: string;
  className?: string;
  /** Autoplay when in viewport (cards). Off for static detail page. */
  autoplayInView?: boolean;
  /** Override the auto-picked aspect ratio. */
  aspectClass?: string;
}

/**
 * Renders the best available media for an event.
 * Auto-picks aspect: video → 9:16, image/slideshow → 4:5.
 * Priority: uploaded video > slideshow > static image.
 */
const EventMedia = ({
  videoFile,
  slideshowData,
  imageUrl,
  title,
  className = "",
  autoplayInView = false,
  aspectClass,
}: EventMediaProps) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(!autoplayInView);

  useEffect(() => {
    if (!autoplayInView || !wrapperRef.current) return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio > 0.5),
      { threshold: [0, 0.5, 1] }
    );
    obs.observe(wrapperRef.current);
    return () => obs.disconnect();
  }, [autoplayInView]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (inView) v.play().catch(() => {});
    else v.pause();
  }, [inView]);

  const frames = slideshowData?.frames || [];
  const isVideo = !!videoFile;
  const aspect = aspectClass ?? (isVideo ? "aspect-[9/16]" : "aspect-[4/5]");

  return (
    <div ref={wrapperRef} className={`relative ${aspect} w-full overflow-hidden bg-muted ${className}`}>
      {videoFile ? (
        <SmartVideo
          ref={videoRef}
          src={videoFile}
          wrapperClassName="absolute inset-0 h-full w-full"
          muted
          loop
          playsInline
          preload="metadata"
          controls
        />
      ) : frames.length > 0 ? (
        <SlideshowPlayer frames={frames} duration={slideshowData?.duration ?? 10} playing={inView} />
      ) : imageUrl ? (
        <img src={imageUrl} alt={title} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground text-xs">
          No media
        </div>
      )}
    </div>
  );
};

export default EventMedia;