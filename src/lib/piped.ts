/** Free YouTube clips via public Piped mirrors + a simple personal ranking. */
const INSTANCES = ["https://api.piped.private.coffee", "https://pipedapi.r4fo.com", "https://pipedapi.kavin.rocks"];

export const TOPICS = [
  "funny shorts", "viral memes shorts", "comedy skits shorts", "funny animals shorts",
  "festival moments shorts", "dance challenge shorts", "kenya comedy shorts", "afrobeats dance shorts",
  "football skills shorts", "gaming funny moments shorts", "anime edits shorts", "concert crowd shorts",
];

export interface PipedClip {
  id: string; title: string; author: string; views: number; duration: number; uploaded: number; topic: string; thumb: string;
}

const PREF_KEY = "festvid_prefs_v1";
type Prefs = { topics: Record<string, number>; authors: Record<string, number>; seen: string[] };
export const getPrefs = (): Prefs => {
  try { return { topics: {}, authors: {}, seen: [], ...JSON.parse(localStorage.getItem(PREF_KEY) || "{}") }; }
  catch { return { topics: {}, authors: {}, seen: [] }; }
};
const savePrefs = (p: Prefs) => localStorage.setItem(PREF_KEY, JSON.stringify({ ...p, seen: p.seen.slice(-400) }));

/** Record a signal: watched (1), liked (3), skipped quickly (-1). */
export const recordSignal = (clip: { id: string; topic?: string; author?: string }, weight: number) => {
  const p = getPrefs();
  if (clip.topic) p.topics[clip.topic] = (p.topics[clip.topic] || 0) + weight;
  if (clip.author) p.authors[clip.author] = (p.authors[clip.author] || 0) + weight;
  if (!p.seen.includes(clip.id)) p.seen.push(clip.id);
  savePrefs(p);
};

const fetchTopic = async (topic: string): Promise<PipedClip[]> => {
  for (const base of INSTANCES) {
    try {
      const r = await fetch(`${base}/search?q=${encodeURIComponent(topic)}&filter=videos`, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) continue;
      const j = await r.json();
      return (j.items || [])
        .filter((it: any) => it.type === "stream" && it.url && it.duration > 0 && it.duration <= 180)
        .map((it: any) => ({
          id: String(it.url).split("v=")[1], title: it.title, author: it.uploaderName || "creator",
          views: it.views || 0, duration: it.duration, uploaded: it.uploaded || 0, topic, thumb: it.thumbnail,
        }));
    } catch { /* try next mirror */ }
  }
  return [];
};

const CACHE_KEY = "festvid_cache_v1";
/** Cached clips for instant load; refreshed in the background. */
export const getCachedFeed = (): PipedClip[] => {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "[]"); } catch { return []; }
};
export const loadFeed = async (): Promise<PipedClip[]> => {
  const fresh = await fetchFeed();
  if (fresh.length) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(fresh)); } catch { /* full */ } return fresh; }
  return getCachedFeed();
};

/** Pick topics weighted by user interest, fetch, then rank. */
const fetchFeed = async (): Promise<PipedClip[]> => {
  const prefs = getPrefs();
  const topics = [...TOPICS].sort((a, b) => (prefs.topics[b] || 0) - (prefs.topics[a] || 0) + (Math.random() - 0.5) * 4).slice(0, 5);
  const lists = await Promise.all(topics.map(fetchTopic));
  const seen = new Set(prefs.seen);
  const uniq = new Map<string, PipedClip>();
  lists.flat().forEach((c) => c.id && !uniq.has(c.id) && uniq.set(c.id, c));
  const now = Date.now();
  const score = (c: PipedClip) => {
    const popularity = Math.log10(c.views + 10);
    const fresh = c.uploaded ? Math.max(0, 3 - (now - c.uploaded) / (1000 * 60 * 60 * 24 * 120)) : 0;
    const interest = (prefs.topics[c.topic] || 0) * 0.6 + (prefs.authors[c.author] || 0) * 0.8;
    const short = c.duration <= 60 ? 1.5 : 0;
    const penalty = seen.has(c.id) ? 6 : 0;
    return popularity + fresh + interest + short - penalty + Math.random() * 1.5;
  };
  return [...uniq.values()].sort((a, b) => score(b) - score(a)).slice(0, 40);
};

export const ytEmbed = (id: string) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&playsinline=1&loop=1&playlist=${id}&controls=0&modestbranding=1&rel=0`;
