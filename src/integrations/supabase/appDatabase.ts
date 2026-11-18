// Application-maintained database types. Keep generated types.ts untouched.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Relationship<Columns extends string[], Relation extends string, ReferencedColumns extends string[]> = {
  foreignKeyName: string;
  columns: Columns;
  isOneToOne: boolean;
  referencedRelation: Relation;
  referencedColumns: ReferencedColumns;
};

type Table<Row, Required extends keyof Row = never, Relations = []> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: Relations;
};

type Profile = {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  phone: string | null;
  favorite_categories: string[] | null;
  created_at: string;
  updated_at: string;
  is_verified: boolean;
  tiktok_url: string | null;
  youtube_url: string | null;
  facebook_url: string | null;
  whatsapp: string | null;
};

type Event = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  video_url: string | null;
  promo_video_url: string | null;
  video_file: string | null;
  slideshow_data: Json | null;
  date: string;
  end_date: string | null;
  time: string;
  location: string;
  category: string;
  price: string | null;
  is_live: boolean | null;
  is_approved: boolean | null;
  ticket_link: string | null;
  whatsapp_link: string | null;
  latitude: number | null;
  longitude: number | null;
  venue_description: string | null;
  organizer_email: string | null;
  created_at: string;
  updated_at: string;
};

type Rsvp = { id: string; user_id: string; event_id: string; status: string; created_at: string };
type Notification = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  event_id: string | null;
  is_read: boolean | null;
  is_pinned: boolean | null;
  created_at: string;
};
type Favorite = { id: string; user_id: string; event_id: string; type: string; created_at: string };
type SecurityQuestion = {
  id: string;
  user_id: string;
  question: string;
  answer_hash: string;
  created_at: string;
  updated_at: string;
};
type Comment = {
  id: string;
  user_id: string;
  target_id: string;
  target_kind: string;
  content: string;
  created_at: string;
};
type Video = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  video_url: string;
  video_type: string;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  file_size_bytes: number | null;
  created_at: string;
};
type Follow = { id: string; follower_id: string; following_id: string; created_at: string };
type Repost = { id: string; user_id: string; target_id: string; target_kind: string; created_at: string };
type Like = { id: string; event_id: string; user_id: string; created_at: string };
type ScrapedEvent = {
  id: string;
  title: string;
  description: string | null;
  date: string | null;
  location: string | null;
  image_url: string | null;
  ticket_link: string | null;
  source_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};
type ScrapeJob = {
  id: string;
  query: string;
  status: string;
  total_found: number | null;
  firecrawl_job_id: string | null;
  error: string | null;
  created_at: string;
};
type InstagramReel = {
  id: string;
  reel_url: string;
  thumbnail_url: string | null;
  caption: string | null;
  author: string | null;
  source_url: string | null;
  scraped_query: string | null;
  created_at: string;
};

type EventWithCounts = Omit<Event, "organizer_email"> & {
  organizer_name: string | null;
  organizer_avatar: string | null;
  organizer_verified: boolean | null;
  going_count: number | null;
  interested_count: number | null;
  likes_count: number | null;
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "14.18" };
  public: {
    Tables: {
      profiles: Table<Profile, "id">;
      events: Table<Event, "user_id" | "title" | "date" | "time" | "location" | "category">;
      rsvps: Table<Rsvp, "user_id" | "event_id", [Relationship<["event_id"], "events", ["id"]>]>;
      notifications: Table<Notification, "user_id" | "type" | "title" | "message">;
      favorites: Table<Favorite, "user_id" | "event_id", [Relationship<["event_id"], "events", ["id"]>]>;
      security_questions: Table<SecurityQuestion, "user_id" | "question" | "answer_hash">;
      comments: Table<Comment, "user_id" | "target_id" | "target_kind" | "content">;
      videos: Table<Video, "user_id" | "title" | "video_url">;
      follows: Table<Follow, "follower_id" | "following_id">;
      reposts: Table<Repost, "user_id" | "target_id" | "target_kind">;
      likes: Table<Like, "event_id" | "user_id">;
      scraped_events: Table<ScrapedEvent, "title">;
      scrape_jobs: Table<ScrapeJob, "query">;
      instagram_reels: Table<InstagramReel, "reel_url">;
    };
    Views: {
      events_with_counts: {
        Row: { [K in keyof EventWithCounts]: EventWithCounts[K] | null };
        Relationships: [];
      };
    };
    Functions: {
      notify_event_owner: {
        Args: { _event_id: string; _type: string; _title: string; _message: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};