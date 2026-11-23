import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Camera, Pencil, Search, Send } from "lucide-react";
import festerLogo from "@/assets/fester-ai-logo.png";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface Msg { from: string; text: string; at: number; read?: boolean }
type Store = Record<string, Msg[]>;
const KEY = "findfest_inbox_v1";
const AI_ID = "fester-ai";
const load = (): Store => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; } };

const ago = (t: number) => {
  const s = (Date.now() - t) / 1000;
  if (s < 86400) return new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return `${Math.floor(s / 86400)}d`;
};

const TABS = ["Messages", "Unread", "Requests"] as const;

const InboxPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [store, setStore] = useState<Store>(load);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Messages");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(store)), [store]);

  const { data: people = [] } = useQuery({
    queryKey: ["inbox-people"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id, username, full_name, avatar_url").limit(50);
      return data ?? [];
    },
  });

  const rows = useMemo(() => people
    .filter((p) => p.id !== user?.id)
    .map((p) => {
      const msgs = store[p.id] || [];
      const last = msgs[msgs.length - 1];
      return { ...p, name: p.full_name || p.username || "User", last, unread: msgs.filter((m) => m.from !== "me" && !m.read).length };
    })
    .filter((r) => r.name.toLowerCase().includes(q.toLowerCase()))
    .filter((r) => tab !== "Unread" || r.unread > 0)
    .filter((r) => tab !== "Requests")
    .sort((a, b) => (b.last?.at || 0) - (a.last?.at || 0)), [people, store, q, tab, user]);

  const [aiName, setAiName] = useState(() => localStorage.getItem("findfest_ai_name") || "Fester AI");
  const [aiTyping, setAiTyping] = useState(false);
  useEffect(() => localStorage.setItem("findfest_ai_name", aiName), [aiName]);
  const aiMsgs = store[AI_ID] || [];
  const aiRow = { id: AI_ID, name: aiName, avatar_url: festerLogo as string | null, last: aiMsgs[aiMsgs.length - 1], unread: 0 };
  const allRows = (tab === "Requests" || !aiName.toLowerCase().includes(q.toLowerCase())) ? rows : [aiRow, ...rows];

  const unreadTotal = rows.reduce((n, r) => n + r.unread, 0);
  const open = openId === AI_ID ? aiRow : rows.find((r) => r.id === openId) || people.find((p) => p.id === openId);

  const send = async () => {
    if (!openId || !draft.trim()) return;
    const text = draft.trim();
    const mine: Msg = { from: "me", text, at: Date.now() };
    const history = [...(store[openId] || []), mine];
    setStore((s) => ({ ...s, [openId]: history }));
    setDraft("");
    if (openId !== AI_ID) return;
    setAiTyping(true);
    try {
      const { data, error } = await supabase.functions.invoke("fester-ai", {
        body: { messages: [
          { role: "system", content: `Your name is ${aiName}. Chat casually like a friend in a messaging app.` },
          ...history.slice(-20).map((m) => ({ role: m.from === "me" ? "user" : "assistant", content: m.text.slice(0, 2000) })),
        ] },
      });
      if (error) throw error;
      const reply = data?.choices?.[0]?.message?.content || data?.error || "Sorry, I couldn't reply.";
      setStore((s) => ({ ...s, [AI_ID]: [...(s[AI_ID] || []), { from: AI_ID, text: reply, at: Date.now(), read: true }] }));
    } catch {
      setStore((s) => ({ ...s, [AI_ID]: [...(s[AI_ID] || []), { from: AI_ID, text: "I'm offline right now — try again soon.", at: Date.now(), read: true }] }));
    } finally { setAiTyping(false); }
  };

  const renameAi = () => {
    const n = window.prompt("Name your AI friend", aiName)?.trim();
    if (n) setAiName(n.slice(0, 30));
  };

  if (!user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6">
        <p className="text-sm text-muted-foreground">Sign in to see your messages.</p>
        <button onClick={() => navigate("/auth")} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground">Sign in</button>
      </main>
    );
  }

  if (openId && open) {
    const msgs = store[openId] || [];
    const name = (open as any).name || (open as any).full_name || (open as any).username || "User";
    return (
      <main className="flex h-[100dvh] flex-col bg-background">
        <header className="flex items-center gap-3 border-b border-border px-3 py-3">
          <button onClick={() => setOpenId(null)} aria-label="Back"><ArrowLeft className="h-5 w-5" /></button>
          <Avatar className="h-9 w-9">{open.avatar_url && <AvatarImage src={open.avatar_url} />}<AvatarFallback>{name[0]}</AvatarFallback></Avatar>
          <p className="font-semibold">{name}</p>
          {openId === AI_ID && <button onClick={renameAi} aria-label="Rename AI" className="ml-auto rounded-full p-2 hover:bg-muted"><Pencil className="h-4 w-4" /></button>}
        </header>
        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {msgs.length === 0 && <p className="pt-10 text-center text-sm text-muted-foreground">Say hi to {name} 👋</p>}
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
              <p className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${m.from === "me" ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted text-foreground"}`}>{m.text}</p>
            </div>
          ))}
          {aiTyping && openId === AI_ID && <p className="text-xs text-muted-foreground">{name} is typing…</p>}
        </div>
        <div className="flex items-center gap-2 border-t border-border p-3 pb-20">
          <input value={draft} maxLength={2000} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Message..." className="flex-1 rounded-full bg-muted px-4 py-2.5 text-sm outline-none" />
          <button onClick={send} aria-label="Send" className="rounded-full bg-primary p-2.5 text-primary-foreground"><Send className="h-4 w-4" /></button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background pb-24">
      <header className="flex items-center justify-between px-4 pt-4">
        <button onClick={() => navigate(-1)} aria-label="Back"><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="text-lg font-bold">Messages{unreadTotal ? ` (${unreadTotal})` : ""}</h1>
        <button onClick={() => setOpenId(AI_ID)} aria-label="New message"><Pencil className="h-5 w-5" /></button>
      </header>
      <div className="relative px-4 pt-3">
        <Search className="absolute left-7 top-1/2 mt-1.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-full rounded-xl bg-muted py-2.5 pl-9 pr-4 text-sm outline-none" />
      </div>
      {/* Notes row */}
      <div className="flex gap-4 overflow-x-auto px-4 pt-4 hide-scrollbar">
        {[{ id: "me", name: "Your note", avatar_url: null as string | null, note: "+ Leave a note" }, { ...aiRow, note: "Ask me anything ✨" }, ...rows.slice(0, 8).map((r) => ({ ...r, note: "" }))].map((n) => (
          <button key={n.id} onClick={() => n.id !== "me" && setOpenId(n.id)} className="flex w-16 shrink-0 flex-col items-center gap-1">
            <div className="relative pt-5">
              {n.note && <span className="absolute left-1/2 top-0 max-w-[80px] -translate-x-1/2 truncate rounded-xl bg-card px-2 py-0.5 text-[9px] text-card-foreground shadow">{n.note}</span>}
              <Avatar className="h-14 w-14">{n.avatar_url && <AvatarImage src={n.avatar_url} />}<AvatarFallback>{n.name[0]}</AvatarFallback></Avatar>
              {n.id !== "me" && <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-background bg-accent" />}
            </div>
            <span className="w-16 truncate text-center text-[11px] text-muted-foreground">{n.name}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto px-4 py-3 hide-scrollbar">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold ${tab === t ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
            {t}{t === "Unread" && unreadTotal ? ` (${unreadTotal})` : ""}
          </button>
        ))}
      </div>
      <ul>
        {allRows.map((r) => (
          <li key={r.id}>
            <button onClick={() => { setOpenId(r.id); setStore((s) => ({ ...s, [r.id]: (s[r.id] || []).map((m) => ({ ...m, read: true })) })); }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/60">
              <div className="relative">
                <Avatar className="h-12 w-12">{r.avatar_url && <AvatarImage src={r.avatar_url} />}<AvatarFallback>{r.name[0]}</AvatarFallback></Avatar>
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background bg-accent" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{r.name}</p>
                <p className="truncate text-xs text-muted-foreground">{r.last ? `${r.last.from === "me" ? "You: " : ""}${r.last.text}` : "Tap to start chatting"}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                {r.last && <span className="text-[11px] text-muted-foreground">{ago(r.last.at)}</span>}
                {r.unread > 0 ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">{r.unread}</span> : <Camera className="h-5 w-5 text-muted-foreground" />}
              </div>
            </button>
          </li>
        ))}
        {allRows.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">No conversations here.</p>}
      </ul>
    </main>
  );
};

export default InboxPage;
