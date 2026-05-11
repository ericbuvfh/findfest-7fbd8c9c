import { forwardRef, useEffect, useRef, useState } from "react";

interface SmartVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
  /** Wrapper className (aspect ratio container). */
  wrapperClassName?: string;
}

/**
 * Renders a video inside a 9:16 wrapper.
 * - Portrait sources (height >= width): object-contain so nothing is cropped,
 *   with a blurred backdrop fill so the frame still feels full-bleed.
 * - Landscape/square sources: object-cover (smart center-crop) so the frame
 *   stays edge-to-edge without letterboxing.
 */
const SmartVideo = forwardRef<HTMLVideoElement, SmartVideoProps>(
  ({ src, wrapperClassName = "", className = "", ...rest }, ref) => {
    const innerRef = useRef<HTMLVideoElement | null>(null);
    const [orientation, setOrientation] = useState<"portrait" | "landscape">("landscape");

    // Merge refs
    const setRefs = (el: HTMLVideoElement | null) => {
      innerRef.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) (ref as React.MutableRefObject<HTMLVideoElement | null>).current = el;
    };

    useEffect(() => {
      const v = innerRef.current;
      if (!v) return;
      const handler = () => {
        if (v.videoWidth && v.videoHeight) {
          setOrientation(v.videoHeight >= v.videoWidth ? "portrait" : "landscape");
        }
      };
      v.addEventListener("loadedmetadata", handler);
      return () => v.removeEventListener("loadedmetadata", handler);
    }, [src]);

    return (
      <div className={`relative overflow-hidden bg-black ${wrapperClassName}`}>
        {orientation === "portrait" && (
          <div
            aria-hidden
            className="absolute inset-0 bg-center bg-cover blur-2xl scale-110 opacity-60"
            style={{ backgroundImage: `url(${src})` }}
          />
        )}
        <video
          ref={setRefs}
          src={src}
          className={`absolute inset-0 h-full w-full ${
            orientation === "portrait" ? "object-contain" : "object-cover"
          } ${className}`}
          {...rest}
        />
      </div>
    );
  }
);

SmartVideo.displayName = "SmartVideo";
export default SmartVideo;