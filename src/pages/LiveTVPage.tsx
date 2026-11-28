import Hls from "hls.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { LoaderCircle, Radio, Search, Tv, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";

const PLAYLIST_URL = "https://iptv-org.github.io/iptv/index.m3u";
const MAX_PLAYLIST_BYTES = 12 * 1024 * 1024;
const MAX_CHANNELS = 2_000;
const PAGE_SIZE = 24;

type Channel = { name: string; url: string; group: string; logo: string | null };

const safeHttpsUrl = (value: string | undefined): string | null => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
};

const parsePlaylist = (playlist: string): Channel[] => {
  const channels: Channel[] = [];
  let metadata = "";
  for (const rawLine of playlist.split(/\r?\n/).slice(0, 250_000)) {
    const line = rawLine.trim();
    if (line.startsWith("#EXTINF:")) {
      metadata = line;
      continue;
    }
    if (!line || line.startsWith("#")) continue;
    const url = safeHttpsUrl(line);
    if (url && metadata) {
      const comma = metadata.indexOf(",");
      const name = (comma >= 0 ? metadata.slice(comma + 1).trim() : "Live channel").slice(0, 100);
      const group = metadata.match(/group-title="([^"]{0,80})"/i)?.[1] || "Live TV";
      const logo = safeHttpsUrl(metadata.match(/tvg-logo="([^"]{1,2048})"/i)?.[1]);
      if (name) channels.push({ name, url, group, logo });
      if (channels.length >= MAX_CHANNELS) break;
    }
    metadata = "";
  }
  return channels;
};

const fetchPlaylistText = async (signal: AbortSignal): Promise<string> => {
  const response = await fetch(PLAYLIST_URL, { signal });
  if (!response.ok) throw new Error("The channel list could not be loaded.");
  const length = Number(response.headers.get("content-length") || 0);
  if (length > MAX_PLAYLIST_BYTES) throw new Error("The channel list is larger than expected.");

  if (!response.body) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > MAX_PLAYLIST_BYTES) throw new Error("The channel list is larger than expected.");
    return text;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_PLAYLIST_BYTES) {
      await reader.cancel();
      throw new Error("The channel list is larger than expected.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
};

const ChannelCard = ({ channel, active, onActive }: {
  channel: Channel;
  active: boolean;
  onActive: () => void;
}) => {
  const cardRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [status, setStatus] = useState<"loading" | "playing" | "error">("loading");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const node = cardRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting && entry.intersectionRatio >= 0.55) onActive();
    }, { threshold: [0.55] });
    observer.observe(node);
    return () => observer.disconnect();
  }, [onActive]);

  useEffect(() => {
    const video = videoRef.current;
    if (!active || !video) return;
    let hls: Hls | null = null;
    let cancelled = false;
    setStatus("loading");
    video.muted = muted;

    const startPlayback = () => {
      void video.play().then(() => {
        if (!cancelled) setStatus("playing");
      }).catch(() => {
        if (!cancelled) setStatus("error");
      });
    };

    if (Hls.isSupported() && /\.m3u8(?:$|[?#])/i.test(channel.url)) {
      hls = new Hls({ enableWorker: true, maxBufferLength: 20, maxMaxBufferLength: 40, manifestLoadingTimeOut: 12_000 });
      hls.on(Hls.Events.MANIFEST_PARSED, startPlayback);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal && !cancelled) setStatus("error");
      });
      hls.loadSource(channel.url);
      hls.attachMedia(video);
    } else {
      video.src = channel.url;
      video.addEventListener("loadeddata", startPlayback, { once: true });
      video.addEventListener("error", () => { if (!cancelled) setStatus("error"); }, { once: true });
      startPlayback();
    }

    return () => {
      cancelled = true;
      video.pause();
      video.removeAttribute("src");
      video.load();
      hls?.destroy();
    };
  }, [active, channel.url, muted, retry]);

  const toggleSound = () => {
    setMuted((current) => !current);
    if (videoRef.current) videoRef.current.muted = !videoRef.current.muted;
  };

  return (
    <article ref={cardRef} className="mx-auto flex min-h-[calc(100svh-7rem)] w-full max-w-[720px] snap-start flex-col justify-center px-3 py-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-bold text-foreground">{channel.name}</p>
          <p className="truncate text-xs text-muted-foreground">{channel.group}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-destructive">
          <Radio className="h-4 w-4" aria-hidden="true" /> LIVE
        </span>
      </div>
      <div className="relative aspect-video w-full overflow-hidden rounded-md bg-foreground">
        {active ? (
          <video ref={videoRef} className="h-full w-full object-contain" playsInline autoPlay muted aria-label={`${channel.name} live stream`} />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            {channel.logo ? <img src={channel.logo} alt="" loading="lazy" className="max-h-20 max-w-[45%] object-contain" /> : <Tv className="h-12 w-12 text-background/40" aria-hidden="true" />}
          </div>
        )}
        {active && status === "loading" && (
          <div className="absolute inset-0 flex items-center justify-center bg-foreground/35 text-background">
            <LoaderCircle className="h-7 w-7 animate-spin" aria-label="Loading live stream" />
          </div>
        )}
        {active && status === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-foreground/85 px-4 text-center text-background">
            <p className="text-sm font-semibold">This stream is unavailable right now.</p>
            <Button size="sm" variant="secondary" onClick={() => setRetry((value) => value + 1)}>Try again</Button>
          </div>
        )}
        {active && status === "playing" && (
          <Button
            variant="secondary"
            size="icon"
            aria-label={muted ? "Turn sound on" : "Mute live stream"}
            title={muted ? "Turn sound on" : "Mute live stream"}
            onClick={toggleSound}
            className="absolute bottom-3 right-3"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
        )}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">Scroll to switch channels</p>
    </article>
  );
};

const LiveTVPage = () => {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const loaderRef = useRef<HTMLDivElement>(null);

  const loadChannels = async () => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20_000);
    setLoading(true);
    setError(null);
    try {
      const playlist = await fetchPlaylistText(controller.signal);
      const parsed = parsePlaylist(playlist);
      if (!parsed.length) throw new Error("No secure live channels were found in the list.");
      setChannels(parsed);
      setVisibleCount(PAGE_SIZE);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Live channels could not be loaded.");
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadChannels();
    // Load the public channel list once when this page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredChannels = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? channels.filter((channel) => `${channel.name} ${channel.group}`.toLowerCase().includes(needle)) : channels;
  }, [channels, query]);
  const visibleChannels = filteredChannels.slice(0, visibleCount);

  useEffect(() => {
    const node = loaderRef.current;
    if (!node || visibleCount >= filteredChannels.length) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setVisibleCount((count) => Math.min(count + PAGE_SIZE, filteredChannels.length));
    }, { rootMargin: "800px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [filteredChannels.length, visibleCount]);

  useEffect(() => { setVisibleCount(PAGE_SIZE); setActiveIndex(-1); }, [query]);

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-0">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 px-3 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[720px] items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Tv className="h-5 w-5 text-primary" aria-hidden="true" />
            <h1 className="text-lg font-extrabold text-foreground">Live TV</h1>
          </div>
          <p className="text-xs text-muted-foreground">{loading ? "Loading channels…" : `${filteredChannels.length.toLocaleString()} channels`}</p>
        </div>
        <label className="mx-auto mt-3 flex max-w-[720px] items-center gap-2 rounded-md bg-muted px-3 py-2 text-muted-foreground">
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a channel"
            aria-label="Find a live TV channel"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </label>
      </header>

      {loading && channels.length === 0 && (
        <div className="flex min-h-[50svh] flex-col items-center justify-center gap-3 px-5 text-center text-muted-foreground">
          <LoaderCircle className="h-7 w-7 animate-spin text-primary" aria-label="Loading channels" />
          <p className="text-sm">Loading free live channels…</p>
        </div>
      )}
      {error && channels.length === 0 && (
        <div className="mx-auto flex min-h-[50svh] max-w-md flex-col items-center justify-center gap-3 px-5 text-center">
          <Tv className="h-9 w-9 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-semibold text-foreground">Live TV is unavailable right now.</p>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button onClick={() => void loadChannels()}>Try again</Button>
        </div>
      )}
      {!loading && channels.length > 0 && filteredChannels.length === 0 && (
        <p className="py-16 text-center text-sm text-muted-foreground">No channels match that search.</p>
      )}
      <main aria-label="Live TV channels">
        {visibleChannels.map((channel, index) => (
          <ChannelCard
            key={`${channel.url}-${index}`}
            channel={channel}
            active={index === activeIndex}
            onActive={() => setActiveIndex(index)}
          />
        ))}
        {visibleCount < filteredChannels.length && <div ref={loaderRef} className="h-8" aria-hidden="true" />}
      </main>
    </div>
  );
};

export default LiveTVPage;