interface EventMediaProps {
  imageUrl?: string | null;
  title: string;
  className?: string;
  /** Override the default 4:5 aspect ratio. */
  aspectClass?: string;
}

/**
 * Renders an event's poster image. FindFest is photo-only — no video media.
 */
const EventMedia = ({ imageUrl, title, className = "", aspectClass = "aspect-[4/5]" }: EventMediaProps) => (
  <div className={`relative ${aspectClass} w-full overflow-hidden bg-muted ${className}`}>
    {imageUrl ? (
      <img src={imageUrl} alt={title} className="absolute inset-0 h-full w-full object-contain" loading="lazy" />
    ) : (
      <div className="absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground text-xs">
        No image
      </div>
    )}
  </div>
);

export default EventMedia;
