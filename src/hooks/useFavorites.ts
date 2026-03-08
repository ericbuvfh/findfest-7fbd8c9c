import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Favorite {
  id: string;
  user_id: string;
  event_id: string;
  type: "liked" | "saved";
  created_at: string;
}

export const useFavorites = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["favorites", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favorites")
        .select("*")
        .eq("user_id", user!.id);
      if (error) throw error;
      return (data ?? []) as Favorite[];
    },
    enabled: !!user,
  });
};

export const useToggleFavorite = () => {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ eventId, type }: { eventId: string; type: "liked" | "saved" }) => {
      if (!user) throw new Error("Not authenticated");

      // Check if exists
      const { data: existing } = await supabase
        .from("favorites")
        .select("id")
        .eq("user_id", user.id)
        .eq("event_id", eventId)
        .eq("type", type)
        .maybeSingle();

      if (existing) {
        await supabase.from("favorites").delete().eq("id", existing.id);
        return { action: "removed" as const };
      } else {
        await supabase.from("favorites").insert({ user_id: user.id, event_id: eventId, type });
        return { action: "added" as const };
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
};

export const useFavoriteEvents = (type: "liked" | "saved") => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["favorite-events", user?.id, type],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favorites")
        .select("event_id, events(*)")
        .eq("user_id", user!.id)
        .eq("type", type);
      if (error) throw error;
      return (data ?? []).map((r: any) => r.events).filter(Boolean);
    },
    enabled: !!user,
  });
};
