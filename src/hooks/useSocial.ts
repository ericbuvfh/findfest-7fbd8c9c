import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/* ---------------- FOLLOWS ---------------- */
export const useFollowing = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  useEffect(() => {
    const ch = supabase
      .channel(`follows-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "follows" }, () =>
        qc.invalidateQueries({ queryKey: ["following"] })
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);
  return useQuery({
    queryKey: ["following", user?.id],
    queryFn: async () => {
      if (!user) return new Set<string>();
      const { data } = await supabase.from("follows" as any).select("following_id").eq("follower_id", user.id);
      return new Set<string>(((data ?? []) as any[]).map((r) => r.following_id));
    },
    enabled: !!user,
  });
};

export const useToggleFollow = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (targetUserId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { data: existing } = await supabase
        .from("follows" as any).select("id")
        .eq("follower_id", user.id).eq("following_id", targetUserId).maybeSingle();
      if (existing) {
        await supabase.from("follows" as any).delete().eq("id", (existing as any).id);
        return "removed" as const;
      }
      await supabase.from("follows" as any).insert({ follower_id: user.id, following_id: targetUserId });
      return "added" as const;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["following"] }),
  });
};

/* ---------------- COMMENTS ---------------- */
export const useComments = (targetId: string | undefined, targetKind: "event" | "video") => {
  const qc = useQueryClient();
  useEffect(() => {
    if (!targetId) return;
    const ch = supabase
      .channel(`comments-rt-${targetId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "comments", filter: `target_id=eq.${targetId}` }, () =>
        qc.invalidateQueries({ queryKey: ["comments", targetId] })
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [targetId, qc]);
  return useQuery({
    queryKey: ["comments", targetId],
    queryFn: async () => {
      if (!targetId) return [];
      const { data } = await supabase
        .from("comments" as any)
        .select("id,user_id,content,created_at")
        .eq("target_id", targetId)
        .eq("target_kind", targetKind)
        .order("created_at", { ascending: false })
        .limit(100);
      return (data ?? []) as any[];
    },
    enabled: !!targetId,
  });
};

export const useAddComment = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { targetId: string; targetKind: "event" | "video"; content: string }) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("comments" as any).insert({
        user_id: user.id, target_id: vars.targetId, target_kind: vars.targetKind, content: vars.content,
      });
      if (error) throw error;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ["comments", v.targetId] }),
  });
};

/* ---------------- REPOSTS ---------------- */
export const useMyReposts = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  useEffect(() => {
    const ch = supabase
      .channel(`reposts-rt-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "reposts" }, () =>
        qc.invalidateQueries({ queryKey: ["my-reposts"] })
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);
  return useQuery({
    queryKey: ["my-reposts", user?.id],
    queryFn: async () => {
      if (!user) return new Set<string>();
      const { data } = await supabase.from("reposts" as any).select("target_id").eq("user_id", user.id);
      return new Set<string>(((data ?? []) as any[]).map((r) => r.target_id));
    },
    enabled: !!user,
  });
};

export const useToggleRepost = () => {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { targetId: string; targetKind: "event" | "video" }) => {
      if (!user) throw new Error("Not authenticated");
      const { data: existing } = await supabase
        .from("reposts" as any).select("id")
        .eq("user_id", user.id).eq("target_id", vars.targetId).maybeSingle();
      if (existing) {
        await supabase.from("reposts" as any).delete().eq("id", (existing as any).id);
        return "removed" as const;
      }
      await supabase.from("reposts" as any).insert({ user_id: user.id, target_id: vars.targetId, target_kind: vars.targetKind });
      return "added" as const;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-reposts"] }),
  });
};