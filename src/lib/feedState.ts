import { getFestBotForPost } from "@/lib/botProfiles";

export type FollowablePost = {
  id: string;
  ownerId?: string | null;
  organizer?: string | null;
  category?: string | null;
};

const CHANNEL_FOLLOWS_KEY = "fest-find-followed-channels";
export const FOLLOW_CHANGED_EVENT = "fest-find-following-changed";

export const getPostFollowKey = (post: FollowablePost): string | null => {
  const bot = getFestBotForPost(post.organizer, post.category);
  if (bot) return `channel:${bot.key}`;
  return post.ownerId ? `user:${post.ownerId}` : null;
};

export const filterFollowedPosts = <T extends FollowablePost>(
  posts: T[],
  followedUserIds: Set<string>,
  followedChannels: Set<string>,
): T[] => posts.filter((post) => {
  const key = getPostFollowKey(post);
  if (key?.startsWith("channel:")) return followedChannels.has(key);
  if (key?.startsWith("user:")) return followedUserIds.has(key.slice("user:".length));
  return false;
});

export const filterUnseenPosts = <T extends { id: string }>(posts: T[], seenIds: Set<string>): T[] =>
  posts.filter((post) => !seenIds.has(post.id));

export const readFollowedChannels = (): Set<string> => {
  if (typeof window === "undefined") return new Set();
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(CHANNEL_FOLLOWS_KEY) || "[]");
    if (!Array.isArray(saved)) return new Set();
    return new Set(saved.filter((value): value is string =>
      typeof value === "string" && /^channel:(memes|arena|beats|cinema|arcade|radar)$/.test(value),
    ));
  } catch {
    return new Set();
  }
};

export const setChannelFollowed = (key: string, followed: boolean): Set<string> => {
  const next = readFollowedChannels();
  if (followed) next.add(key);
  else next.delete(key);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CHANNEL_FOLLOWS_KEY, JSON.stringify([...next]));
    } catch { /* local following remains available for this session */ }
    window.dispatchEvent(new Event(FOLLOW_CHANGED_EVENT));
  }
  return next;
};