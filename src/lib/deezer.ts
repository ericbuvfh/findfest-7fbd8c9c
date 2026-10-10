export interface DeezerTrack {
  id: number;
  title: string;
  artist: string;
  cover: string;
  preview: string;
}

/** Deezer's public API has no CORS, but supports JSONP — works straight from the browser. */
const jsonp = <T,>(url: string): Promise<T> =>
  new Promise((resolve, reject) => {
    const cb = `dz_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const s = document.createElement("script");
    const w = window as unknown as Record<string, unknown>;
    const timer = setTimeout(() => { cleanup(); reject(new Error("timeout")); }, 8000);
    const cleanup = () => { clearTimeout(timer); delete w[cb]; s.remove(); };
    w[cb] = (data: T) => { cleanup(); resolve(data); };
    s.src = `${url}${url.includes("?") ? "&" : "?"}output=jsonp&callback=${cb}`;
    s.onerror = () => { cleanup(); reject(new Error("network")); };
    document.body.appendChild(s);
  });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const map = (t: any): DeezerTrack => ({
  id: t.id, title: t.title, artist: t.artist?.name ?? "", cover: t.album?.cover_medium ?? "", preview: t.preview ?? "",
});

export const searchDeezer = async (q: string): Promise<DeezerTrack[]> => {
  const url = q.trim()
    ? `https://api.deezer.com/search?q=${encodeURIComponent(q.trim().slice(0, 100))}&limit=25`
    : `https://api.deezer.com/chart/0/tracks?limit=25`;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = await jsonp<{ data?: any[] }>(url);
  return (d.data ?? []).filter((t) => t.preview).map(map);
};

/** Deezer preview links expire, so fetch a fresh one right before playing. */
export const freshPreview = async (id: number): Promise<string> => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const t = await jsonp<any>(`https://api.deezer.com/track/${id}`);
  return t?.preview ?? "";
};

/** Turns a pasted video link into something we can play inline. */
export const toEmbed = (raw?: string | null): { kind: "iframe" | "video"; src: string } | null => {
  if (!raw) return null;
  const url = raw.trim();
  let m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (m) return { kind: "iframe", src: `https://www.youtube.com/embed/${m[1]}?playsinline=1` };
  m = url.match(/tiktok\.com\/.*\/video\/(\d+)/);
  if (m) return { kind: "iframe", src: `https://www.tiktok.com/embed/v2/${m[1]}` };
  m = url.match(/streamable\.com\/(?:e\/)?(\w+)/);
  if (m) return { kind: "iframe", src: `https://streamable.com/e/${m[1]}` };
  m = url.match(/vimeo\.com\/(\d+)/);
  if (m) return { kind: "iframe", src: `https://player.vimeo.com/video/${m[1]}` };
  m = url.match(/instagram\.com\/(?:reel|p)\/([\w-]+)/);
  if (m) return { kind: "iframe", src: `https://www.instagram.com/reel/${m[1]}/embed` };
  if (/^https?:\/\/.+\.(mp4|webm|mov)(\?.*)?$/i.test(url)) return { kind: "video", src: url };
  return null;
};

/** Thumbnail for a video link, when one can be derived. */
export const videoThumb = (raw?: string | null): string | null => {
  const m = raw?.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? `https://img.youtube.com/vi/${m[1]}/hqdefault.jpg` : null;
};
