import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, X, RefreshCw, Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { usePendingScrapedEvents } from "@/hooks/useScrapedEvents";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function AdminScrapedEvents() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: events = [], isLoading, refetch } = usePendingScrapedEvents();
  const [query, setQuery] = useState("events in Nairobi this weekend");
  const [running, setRunning] = useState(false);

  async function runScrape() {
    if (!query.trim()) return;
    setRunning(true);
    try {
      const { data, error } = await supabase.functions.invoke("firecrawl-trigger", {
        body: { query, limit: 10 },
      });
      if (error) throw error;
      toast({ title: "Scrape complete", description: `Found ${data?.found ?? 0}, inserted ${data?.inserted ?? 0}` });
      qc.invalidateQueries({ queryKey: ["scraped_events"] });
    } catch (e: any) {
      toast({ title: "Scrape failed", description: e.message, variant: "destructive" });
    } finally {
      setRunning(false);
    }
  }

  async function setStatus(id: string, status: "approved" | "rejected") {
    const { error } = await supabase.from("scraped_events").update({ status }).eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    qc.invalidateQueries({ queryKey: ["scraped_events"] });
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 px-4 py-3 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)}><ArrowLeft className="h-5 w-5" /></button>
          <h1 className="text-sm font-bold">Scraped Events (Admin)</h1>
        </div>
      </header>

      <div className="space-y-3 p-4">
        <div className="flex gap-2">
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search query" />
          <Button onClick={runScrape} disabled={running}>
            {running ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span className="ml-1">Scrape</span>
          </Button>
          <Button variant="outline" onClick={() => refetch()}>Refresh</Button>
        </div>

        {isLoading && <p className="text-xs text-muted-foreground">Loading…</p>}
        {!isLoading && events.length === 0 && (
          <p className="text-xs text-muted-foreground">No pending events. Run a scrape above.</p>
        )}

        <div className="space-y-3">
          {events.map((ev) => (
            <div key={ev.id} className="overflow-hidden rounded-xl border border-border bg-card">
              {ev.image_url && (
                <img src={ev.image_url} alt={ev.title} className="aspect-[4/5] w-full object-cover" />
              )}
              <div className="space-y-1 p-3">
                <h3 className="text-sm font-bold uppercase">{ev.title}</h3>
                <p className="line-clamp-3 text-xs text-muted-foreground">{ev.description}</p>
                <p className="text-[10px] text-muted-foreground">
                  {ev.location} {ev.date ? `· ${new Date(ev.date).toLocaleDateString()}` : ""}
                </p>
                {ev.source_url && (
                  <a href={ev.source_url} target="_blank" rel="noreferrer" className="block truncate text-[10px] text-primary">
                    {ev.source_url}
                  </a>
                )}
                <div className="flex gap-2 pt-2">
                  <Button size="sm" onClick={() => setStatus(ev.id, "approved")} className="flex-1 bg-green-600 hover:bg-green-700">
                    <Check className="h-3 w-3" /> Approve
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => setStatus(ev.id, "rejected")} className="flex-1">
                    <X className="h-3 w-3" /> Reject
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}