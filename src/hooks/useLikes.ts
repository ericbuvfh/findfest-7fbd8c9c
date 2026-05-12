import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Returns the set of event IDs the current user has liked.
 * Subscribes to realtime so counts and self-like status update instantly.
 */
export const useMyLikes = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel(`likes-realtime-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "likes" }, () => {
        qc.invalidateQueries({ queryKey: ["my-likes"] });
        qc.invalidateQueries({ queryKey: ["events"] });
        qc.invalidateQueries({ queryKey: ["event"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  return useQuery({
    queryKey: ["my-likes", user?.id],
    queryFn: async () => {
      if (!user) return new Set<string>();
      const { data, error } = await supabase
        .from("likes")
        .select("event_id")
        .eq("user_id", user.id);
      if (error) throw error;
      return new Set<string>((data ?? []).map((r: { event_id: string }) => r.event_id));
    },
    enabled: !!user,
  });
};

export const useToggleLike = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (eventId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { data: existing } = await supabase
        .from("likes")
        .select("id")
        .eq("user_id", user.id)
        .eq("event_id", eventId)
        .maybeSingle();
      if (existing) {
        await supabase.from("likes").delete().eq("id", existing.id);
        return "removed" as const;
      }
      await supabase.from("likes").insert({ user_id: user.id, event_id: eventId });
      return "added" as const;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-likes"] });
      qc.invalidateQueries({ queryKey: ["events"] });
    },
  });
};