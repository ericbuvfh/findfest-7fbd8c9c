import { Search, ArrowLeft, X, ArrowUpLeft, Hash, Video, MapPin, Play, MoreHorizontal } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { categories } from "@/data/events";
import { useEvents } from "@/hooks/useEvents";

const TABS = ["Top", "Places", "Hashtags", "Videos", "Photos"] as const;
type Tab = (typeof TABS)[number];

const SEEDS = ["music fest", "beach party", "tech meetup", "gospel sunday", "food market", "comedy night", "art exhibition", "night life", "hiking trip", "football match"];

const fmt = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : String(n));
const hashNum = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

const Highlight = ({ text, q }: { text: string; q: string }) => {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (!q || i < 0) return <span>{text}</span>;
  return (<span><span className="text-primary">{text.slice(0, i + q.length)}</span>{text.slice(i + q.length)}</span>);
};

const ExplorePage = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data: events = [] } = useEvents();
  const [query, setQuery] = useState(params.get("q") || "");
  const [submitted, setSubmitted] = useState(params.get("q") || "");
  const [tab, setTab] = useState<Tab>("Top");
  const inputRef = useRef<HTMLInputElement>(null);
  const typing = query !== submitted || !submitted;

  const pool = useMemo(() => {
    const words = new Set<string>(SEEDS);
    categories.forEach((c) => words.add(c.toLowerCase()));
    events.forEach((e) => { words.add(e.title.toLowerCase()); words.add(e.location.toLowerCase()); });
    return [...words];
  }, [events]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pool.slice(0, 10);
    const starts = pool.filter((w) => w.startsWith(q));
    const has = pool.filter((w) => !w.startsWith(q) && w.includes(q));
    const extra = [`${q} near me`, `${q} this weekend`, `best ${q} 2026`, `${q} tickets`];
    return [...new Set([...starts, ...has, ...extra])].slice(0, 10);
  }, [query, pool]);

  const results = useMemo(() => {
    const q = submitted.toLowerCase();
    return events.filter((e) => [e.title, e.category, e.location, e.description || ""].some((f) => f.toLowerCase().includes(q)));
  }, [events, submitted]);

  const places = useMemo(() => [...new Set(results.map((e) => e.location))], [results]);
  const tags = useMemo(() => {
    const base = submitted.replace(/^#/, "").replace(/\s+/g, "").toLowerCase();
    return [base, base + "2026", base + "kenya", base + "vibes", base + "life", "best" + base].map((t) => ({ t, n: hashNum(t) % 900000 + 100 }));
  }, [submitted]);

  const go = (term: string) => { setQuery(term); setSubmitted(term); setTab("Top"); inputRef.current?.blur(); };
  const isVideo = (u?: string | null) => !!u && /\.(mp4|webm|mov)/i.test(u);

  const Card = (e: (typeof events)[number]) => (
    <button key={e.id} onClick={() => navigate(`/event/${e.id}`)} className="relative aspect-[3/4] overflow-hidden rounded-xl bg-muted text-left">
      {e.image_url && !isVideo(e.image_url) && <img src={e.image_url} alt={e.title} className="h-full w-full object-cover" />}
      {isVideo(e.image_url) && <video src={e.image_url!} muted className="h-full w-full object-cover" />}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-foreground/80 to-transparent p-2">
        <p className="line-clamp-2 text-xs font-semibold text-background">{e.title}</p>
      </div>
      {isVideo(e.image_url) && <Play className="absolute right-2 top-2 h-4 w-4 fill-background text-background" />}
    </button>
  );

  return (
    <div className="min-h-screen bg-background pb-28">
      <div className="sticky top-0 z-20 bg-background pt-3">
        <div className="flex items-center gap-2 px-3 pb-2">
          <button onClick={() => navigate(-1)} aria-label="Back" className="p-1"><ArrowLeft className="h-6 w-6" /></button>
          <div className="flex flex-1 items-center gap-2 rounded-lg bg-muted px-3 py-2">
            <Search className="h-5 w-5 text-foreground" />
            <input ref={inputRef} value={query} autoFocus={!submitted} placeholder="Search"
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && query.trim() && go(query.trim())}
              className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
            {query && <button aria-label="Clear" onClick={() => { setQuery(""); setSubmitted(""); inputRef.current?.focus(); }} className="rounded-full bg-muted-foreground/60 p-0.5"><X className="h-3 w-3 text-background" /></button>}
          </div>
          {typing ? (
            <button onClick={() => query.trim() && go(query.trim())} className="px-1 text-[15px] font-semibold text-primary">Search</button>
          ) : (<button aria-label="More" className="p-1"><MoreHorizontal className="h-5 w-5" /></button>)}
        </div>
        {!typing && (
          <div className="flex gap-6 overflow-x-auto border-b border-border px-4 hide-scrollbar">
            {TABS.map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap border-b-2 pb-2.5 text-[15px] font-semibold ${tab === t ? "border-foreground text-foreground" : "border-transparent text-muted-foreground"}`}>{t}</button>
            ))}
          </div>
        )}
      </div>

      {typing ? (
        <ul className="px-3 pt-1">
          {suggestions.map((s) => (
            <li key={s} className="flex items-center gap-3 py-2.5">
              <button onClick={() => go(s)} className="flex flex-1 items-center gap-3 text-left">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted"><Search className="h-4 w-4 text-muted-foreground" /></span>
                <span className="text-[16px] font-semibold"><Highlight text={s} q={query.trim()} /></span>
              </button>
              <button aria-label={`Fill ${s}`} onClick={() => { setQuery(s); inputRef.current?.focus(); }} className="p-1"><ArrowUpLeft className="h-5 w-5 text-muted-foreground" /></button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="px-3 pt-3">
          {tab === "Hashtags" && tags.map(({ t, n }) => (
            <div key={t} className="flex items-center gap-3 py-2.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted"><Hash className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1"><p className="truncate text-[16px] font-semibold">{t}</p><p className="text-sm text-muted-foreground">{fmt(n)} posts</p></div>
              <button onClick={() => navigate(`/videos`)} aria-label="Watch" className="flex h-8 w-16 items-center justify-center rounded-full bg-primary"><Video className="h-4 w-4 fill-primary-foreground text-primary-foreground" /></button>
            </div>
          ))}
          {tab === "Places" && (places.length ? places : [submitted]).map((p) => (
            <div key={p} className="flex items-center gap-3 py-2.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted"><MapPin className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1"><p className="truncate text-[16px] font-semibold capitalize">{p}</p><p className="text-sm text-muted-foreground">{fmt(hashNum(p) % 90000 + 50)} posts</p></div>
              <button onClick={() => go(p)} className="h-8 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">View</button>
            </div>
          ))}
          {(tab === "Top" || tab === "Photos" || tab === "Videos") && (() => {
            const list = results.filter((e) => tab === "Top" || (tab === "Videos" ? isVideo(e.image_url) : !isVideo(e.image_url)));
            return list.length ? <div className="grid grid-cols-2 gap-2">{list.map(Card)}</div>
              : <p className="py-16 text-center text-sm text-muted-foreground">No {tab.toLowerCase()} found for “{submitted}”.</p>;
          })()}
        </div>
      )}
    </div>
  );
};

export default ExplorePage;
