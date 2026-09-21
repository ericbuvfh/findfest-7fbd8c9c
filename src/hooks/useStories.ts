import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { compressImage } from "@/lib/compress";
import { uploadWithProgress } from "@/lib/uploadWithProgress";

export interface Story {
  id: string;
  userId: string;
  imageUrl: string;
  caption: string | null;
  createdAt: string;
  authorName: string;
  authorAvatar: string | null;
}

export interface StoryGroup {
  userId: string;
  authorName: string;
  authorAvatar: string | null;
  stories: Story[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Stories are stored in `videos` with video_type = 'story' and expire after 24h. */
export const useStories = () =>
  useQuery({
    queryKey: ["stories"],
    refetchInterval: 60_000,
    queryFn: async (): Promise<StoryGroup[]> => {
      const since = new Date(Date.now() - DAY_MS).toISOString();
      const { data, error } = await supabase
        .from("videos")
        .select("id, user_id, video_url, title, created_at")
        .eq("video_type", "story")
        .gte("created_at", since)
        .order("created_at", { ascending: true });
      if (error) throw error;

      const rows = data || [];
      const ids = [...new Set(rows.map((r) => r.user_id))];
      let profiles: Record<string, { full_name: string | null; avatar_url: string | null }> = {};
      if (ids.length) {
        const { data: profs } = await supabase
          .from("profiles")
          .select("id, full_name, username, avatar_url")
          .in("id", ids);
        profiles = Object.fromEntries(
          (profs || []).map((p: any) => [p.id, { full_name: p.full_name || p.username, avatar_url: p.avatar_url }])
        );
      }

      const groups = new Map<string, StoryGroup>();
      for (const r of rows) {
        const prof = profiles[r.user_id];
        const story: Story = {
          id: r.id,
          userId: r.user_id,
          imageUrl: r.video_url,
          caption: r.title && r.title !== "story" ? r.title : null,
          createdAt: r.created_at,
          authorName: prof?.full_name || "Someone",
          authorAvatar: prof?.avatar_url || null,
        };
        const g = groups.get(r.user_id);
        if (g) g.stories.push(story);
        else
          groups.set(r.user_id, {
            userId: r.user_id,
            authorName: story.authorName,
            authorAvatar: story.authorAvatar,
            stories: [story],
          });
      }
      return [...groups.values()];
    },
  });

export const useUploadStory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      file,
      caption,
      onProgress,
    }: {
      file: File;
      caption?: string;
      onProgress?: (pct: number) => void;
    }) => {
      const { data: auth } = await supabase.auth.getUser();
      const user = auth.user;
      if (!user) throw new Error("Please sign in to add a story");

      const compressed = await compressImage(file, { maxDim: 1280, quality: 0.8, aspect: "9:16" });
      const path = `${user.id}/stories/${Date.now()}-${Math.random().toString(36).slice(2)}.webp`;
      const url = await uploadWithProgress({
        bucket: "event-images",
        path,
        file: compressed,
        contentType: compressed.type || "image/webp",
        onProgress,
      });

      const { error } = await supabase.from("videos").insert({
        user_id: user.id,
        video_url: url,
        thumbnail_url: url,
        video_type: "story",
        title: caption?.slice(0, 120) || "story",
      });
      if (error) throw error;
      return url;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stories"] }),
  });
};

/** Best-effort cleanup of the signed-in user's stories older than 24h. */
export const usePruneExpiredStories = () =>
  useMutation({
    mutationFn: async (userId: string) => {
      const cutoff = new Date(Date.now() - DAY_MS).toISOString();
      await supabase
        .from("videos")
        .delete()
        .eq("user_id", userId)
        .eq("video_type", "story")
        .lt("created_at", cutoff);
    },
  });
