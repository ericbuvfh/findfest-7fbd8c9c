import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface HighlightItem {
  id: string;
  source: "video" | "event" | "slideshow";
  /** Raw UUID of the underlying row in `videos` or `events` — used for likes/comments/reposts. */
  target_id: string;
  /** Whether the like/comment row should reference an event or a video. */
  target_kind: "event" | "video";
  title: string;
  description?: string | null;
  video_url: string;
  /** "upload" | "instagram" — only set for `source === "video"`. */
  video_type?: string;
  user_id: string;
  created_at: string;
  event_id?: string;
}

const PAGE_SIZE = 10;
const HIGHLIGHTS_LIMIT = 50;

/**
 * Unified Event Highlights feed:
 *   - standalone videos (`videos` table)
 *   - event videos       (`events.video_file`)
 *   - slideshow-derived  (`events.slideshow_data` first frame, treated as a still clip)
 * Sorted by created_at desc, paginated by `PAGE_SIZE` after the merge.
 */
export function useHighlights() {
  return useInfiniteQuery({
    queryKey: ["highlights"],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const from = pageParam * PAGE_SIZE;
      const to = from + HIGHLIGHTS_LIMIT - 1;

      const [videosRes, eventsRes, reelsRes] = await Promise.all([
        supabase
          .from("videos" as any)
          .select("id,title,description,video_url,video_type,user_id,created_at")
          .order("created_at", { ascending: false })
          .range(from, to),
        supabase
          .from("events")
          .select("id,title,description,video_file,slideshow_data,user_id,created_at")
          .or("video_file.not.is.null,slideshow_data.not.is.null")
          .order("created_at", { ascending: false })
          .range(from, to),
        supabase
          .from("instagram_reels" as any)
          .select("id,reel_url,caption,thumbnail_url,author,created_at")
          .order("created_at", { ascending: false })
          .range(from, to),
      ]);

      const items: HighlightItem[] = [];

      ((videosRes.data || []) as any[]).forEach((v) => {
        items.push({
          id: `video-${v.id}`,
          source: "video",
          target_id: v.id,
          target_kind: "video",
          title: v.title,
          description: v.description,
          video_url: v.video_url,
          video_type: v.video_type,
          user_id: v.user_id,
          created_at: v.created_at,
        });
      });

      ((eventsRes.data || []) as any[]).forEach((e) => {
        if (e.video_file) {
          items.push({
            id: `event-${e.id}`,
            source: "event",
            target_id: e.id,
            target_kind: "event",
            title: e.title,
            description: e.description,
            video_url: e.video_file,
            user_id: e.user_id,
            created_at: e.created_at,
            event_id: e.id,
          });
        } else if (e.slideshow_data?.frames?.[0]?.url) {
          items.push({
            id: `slide-${e.id}`,
            source: "slideshow",
            target_id: e.id,
            target_kind: "event",
            title: e.title,
            description: e.description,
            // Slideshow plays as a still image clip in the feed.
            video_url: e.slideshow_data.frames[0].url,
            user_id: e.user_id,
            created_at: e.created_at,
            event_id: e.id,
          });
        }
      });

      ((reelsRes.data || []) as any[]).forEach((r) => {
        items.push({
          id: `reel-${r.id}`,
          source: "video",
          target_id: r.id,
          target_kind: "video",
          title: r.author ? `@${r.author}` : "Instagram Reel",
          description: r.caption,
          video_url: r.reel_url,
          video_type: "instagram",
          user_id: r.id,
          created_at: r.created_at,
        });
      });

      items.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      const pageItems = items.slice(0, HIGHLIGHTS_LIMIT);
      const hasMore =
        (videosRes.data?.length ?? 0) >= HIGHLIGHTS_LIMIT ||
        (eventsRes.data?.length ?? 0) >= HIGHLIGHTS_LIMIT ||
        (reelsRes.data?.length ?? 0) >= HIGHLIGHTS_LIMIT;

      return { items: pageItems, hasMore };
    },
    getNextPageParam: (last, all) => (last.hasMore ? all.length : undefined),
  });
}