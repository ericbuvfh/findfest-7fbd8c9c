import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ExternalEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  category: string;
  price: string;
  image_url: string | null;
  is_live: boolean;
  going_count: number;
  interested_count: number;
  organizer_name: string;
  source: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  description: string;
  url: string;
  image: string | null;
  source: string;
  published_at: string;
  category: string;
}

export const useExternalEvents = (country = "KE") => {
  return useQuery({
    queryKey: ["external-events", country],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("fetch-events", {
        body: null,
        method: "GET",
        headers: {},
      });
      // supabase.functions.invoke doesn't support query params, so use fetch
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/fetch-events?country=${country}&limit=20`,
        {
          headers: {
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
        }
      );
      if (!res.ok) {
        const err = await res.text();
        console.warn("fetch-events error:", err);
        return [];
      }
      const json = await res.json();
      return (json.events || []) as ExternalEvent[];
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
};

export const useSportsEvents = () => {
  return useQuery({
    queryKey: ["sports-events"],
    queryFn: async () => {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/fetch-sports?limit=15`,
        {
          headers: {
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
        }
      );
      if (!res.ok) {
        const err = await res.text();
        console.warn("fetch-sports error:", err);
        return [];
      }
      const json = await res.json();
      return (json.events || []) as ExternalEvent[];
    },
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });
};

export const useNewsArticles = () => {
  return useQuery({
    queryKey: ["news-articles"],
    queryFn: async () => {
      const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
      const res = await fetch(
        `https://${projectId}.supabase.co/functions/v1/fetch-news?limit=10`,
        {
          headers: {
            "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
        }
      );
      if (!res.ok) {
        const err = await res.text();
        console.warn("fetch-news error:", err);
        return [];
      }
      const json = await res.json();
      return (json.articles || []) as NewsArticle[];
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
};
