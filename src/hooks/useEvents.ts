import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { localDb } from "@/lib/localDb";
import { connectivity, useConnectivity } from "@/lib/connectivity";

export interface DbEvent {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  video_url?: string | null;
  promo_video_url?: string | null;
  video_file?: string | null;
  slideshow_data?: { frames?: { url: string }[]; duration?: number } | null;
  ticket_link?: string | null;
  whatsapp_link?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  venue_description?: string | null;
  organizer_email?: string | null;
  date: string;
  end_date?: string | null;
  time: string;
  location: string;
  category: string;
  price: string;
  is_live: boolean;
  is_approved: boolean;
  created_at: string;
  updated_at: string;
  organizer_name?: string;
  organizer_avatar?: string;
  organizer_verified?: boolean;
  going_count?: number;
  interested_count?: number;
  likes_count?: number;
}

export const useEvents = () => {
  const qc = useQueryClient();
  useEffect(() => {
    const channel = supabase
      .channel("events-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "events" }, () => {
        qc.invalidateQueries({ queryKey: ["events"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [qc]);

  const { status } = useConnectivity();
  return useQuery({
    queryKey: ["events", status === "online"],
    networkMode: "always",
    queryFn: async () => {
      const readCache = async () =>
        (await localDb.getAll<DbEvent>("posts")).sort((a, b) => b.created_at.localeCompare(a.created_at));
      if (!connectivity.isCloud()) return readCache();
      try {
        const { data, error } = await supabase
          .from("events_with_counts")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200);
        if (error) throw error;
        const rows = (data ?? []) as DbEvent[];
        void localDb.clear("posts").then(() => localDb.putMany("posts", rows));
        return rows;
      } catch (e) {
        console.warn("[events] cloud failed, using local cache", e);
        return readCache();
      }
    },
  });
};

export const useEvent = (id: string) => {
  return useQuery({
    queryKey: ["event", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events_with_counts")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as DbEvent;
    },
    enabled: !!id,
  });
};

export const useMyEvents = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["my-events", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("user_id", userId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as DbEvent[];
    },
    enabled: !!userId,
  });
};

export const useRsvpEvents = (userId: string | undefined, status: string) => {
  return useQuery({
    queryKey: ["rsvp-events", userId, status],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rsvps")
        .select("event_id, events(*)")
        .eq("user_id", userId!)
        .eq("status", status);
      if (error) throw error;
      return (data ?? []).map((r: any) => r.events).filter(Boolean) as DbEvent[];
    },
    enabled: !!userId,
  });
};
