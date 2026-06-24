import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ScrapedEvent {
  id: string;
  title: string;
  description: string | null;
  date: string | null;
  location: string | null;
  image_url: string | null;
  ticket_link: string | null;
  source_url: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export const useApprovedScrapedEvents = () => {
  const qc = useQueryClient();
  useEffect(() => {
    const ch = supabase
      .channel(`scraped-events-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "scraped_events" }, () => {
        qc.invalidateQueries({ queryKey: ["scraped_events", "approved"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  return useQuery({
    queryKey: ["scraped_events", "approved"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("scraped_events")
        .select("*")
        .neq("status", "rejected")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data || []) as ScrapedEvent[];
    },
  });
};

export const usePendingScrapedEvents = () => {
  return useQuery({
    queryKey: ["scraped_events", "pending"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("scraped_events")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as ScrapedEvent[];
    },
  });
};