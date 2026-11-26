export type FestBotProfile = {
  key: "memes" | "arena" | "beats" | "cinema" | "arcade" | "radar";
  name: string;
  username: string;
  categoryLabel: string;
  emoji: string;
  icon: "laugh" | "trophy" | "audio" | "clapperboard" | "gamepad" | "radar";
  background: string;
  foreground: string;
};

export const FEST_BOTS: Record<FestBotProfile["key"], FestBotProfile> = {
  memes: { key: "memes", name: "FestMemes", username: "festmemes", categoryLabel: "Memes", emoji: "😂", icon: "laugh", background: "bg-primary", foreground: "text-primary-foreground" },
  arena: { key: "arena", name: "FestArena", username: "festarena", categoryLabel: "Sports", emoji: "⚽", icon: "trophy", background: "bg-secondary", foreground: "text-secondary-foreground" },
  beats: { key: "beats", name: "FestBeats", username: "festbeats", categoryLabel: "Music", emoji: "🎵", icon: "audio", background: "bg-accent", foreground: "text-accent-foreground" },
  cinema: { key: "cinema", name: "FestCinema", username: "festcinema", categoryLabel: "Movies & TV", emoji: "🎬", icon: "clapperboard", background: "bg-foreground", foreground: "text-background" },
  arcade: { key: "arcade", name: "FestArcade", username: "festarcade", categoryLabel: "Anime & Gaming", emoji: "🎮", icon: "gamepad", background: "bg-muted", foreground: "text-primary" },
  radar: { key: "radar", name: "FestRadar", username: "festradar", categoryLabel: "News & Culture", emoji: "⚡", icon: "radar", background: "bg-destructive", foreground: "text-destructive-foreground" },
};

export const getFestBotForCategory = (category?: string): FestBotProfile => {
  const value = (category || "").toLowerCase();
  if (/mem|viral/.test(value)) return FEST_BOTS.memes;
  if (/sport|arena|football|basketball/.test(value)) return FEST_BOTS.arena;
  if (/music|beat/.test(value)) return FEST_BOTS.beats;
  if (/anime|gaming|game|arcade/.test(value)) return FEST_BOTS.arcade;
  if (/movie|film|cinema|entertain/.test(value)) return FEST_BOTS.cinema;
  return FEST_BOTS.radar;
};

export const getFestBotForPost = (author?: string | null, category?: string): FestBotProfile | null => {
  const value = (author || "").trim().toLowerCase();
  const isBot = value === "findfest ai" || Object.values(FEST_BOTS).some((bot) => value === bot.name.toLowerCase() || value === bot.username);
  return isBot ? getFestBotForCategory(category) : null;
};