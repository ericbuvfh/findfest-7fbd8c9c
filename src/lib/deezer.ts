import { supabase } from "@/integrations/supabase/client";

export interface DeezerTrack {
  id: number;
  title: string;
  artist: string;
  cover: string;
  preview: string;
}

export const searchDeezer = async (q: string): Promise<DeezerTrack[]> => {
  const { data, error } = await supabase.functions.invoke("deezer-search", { body: { q } });
  if (error) throw error;
  return (data as { tracks?: DeezerTrack[] })?.tracks ?? [];
};

/** Deezer preview links expire, so fetch a fresh one right before playing. */
export const freshPreview = async (id: number): Promise<string> => {
  const { data, error } = await supabase.functions.invoke("deezer-search", { body: { id } });
  if (error) throw error;
  return (data as { track?: DeezerTrack })?.track?.preview ?? "";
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
