import { useEffect, useRef } from "react";

interface InstagramEmbedProps {
  url: string;
  className?: string;
}

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } };
  }
}

let scriptLoading: Promise<void> | null = null;
const loadIgScript = () => {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.instgrm) return Promise.resolve();
  if (scriptLoading) return scriptLoading;
  scriptLoading = new Promise<void>((resolve) => {
    const s = document.createElement("script");
    s.src = "https://www.instagram.com/embed.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.body.appendChild(s);
  });
  return scriptLoading;
};

/**
 * Renders an Instagram post/reel/tv embed. Lazy-loads IG's embed.js once and
 * triggers `instgrm.Embeds.process()` so the blockquote is replaced with the
 * real player. Falls back to a link if the script is blocked.
 */
const InstagramEmbed = ({ url, className = "" }: InstagramEmbedProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    loadIgScript().then(() => {
      if (cancelled) return;
      try { window.instgrm?.Embeds.process(); } catch {}
    });
    return () => { cancelled = true; };
  }, [url]);

  // Normalize: strip query, ensure trailing slash for IG embed.
  const clean = url.split("?")[0].replace(/\/$/, "") + "/";

  return (
    <div ref={ref} className={`flex items-center justify-center bg-black ${className}`}>
      <blockquote
        className="instagram-media"
        data-instgrm-captioned
        data-instgrm-permalink={clean}
        data-instgrm-version="14"
        style={{
          background: "#000",
          border: 0,
          margin: 0,
          maxWidth: "540px",
          minWidth: "280px",
          width: "100%",
        }}
      >
        <a href={clean} target="_blank" rel="noreferrer" className="text-white/70 text-xs underline">
          View on Instagram
        </a>
      </blockquote>
    </div>
  );
};

export const isInstagramUrl = (u: string) =>
  /^https?:\/\/(www\.)?instagram\.com\/(p|reel|tv)\/[A-Za-z0-9_-]+/i.test(u.trim());

export default InstagramEmbed;