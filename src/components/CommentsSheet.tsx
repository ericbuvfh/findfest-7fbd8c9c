import RichText from "@/components/RichText";
import { useState } from "react";
import { Heart, Send, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useComments, useAddComment } from "@/hooks/useSocial";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import VerifiedBadge from "@/components/VerifiedBadge";

const EMOJIS = ["💜", "😭", "😂", "🥶", "👍", "💃", "💖", "🔥"];

const timeAgo = (d: string) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
};

interface Props { targetId: string; open: boolean; onClose: () => void; }

const CommentsSheet = ({ targetId, open, onClose }: Props) => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { data: comments = [] } = useComments(open ? targetId : undefined, "event");
  const addComment = useAddComment();
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const ids = [...new Set(comments.map((c: any) => c.user_id).filter(Boolean))].sort();
  const { data: people = {} } = useQuery({
    queryKey: ["comment-authors", ids.join(",")],
    enabled: ids.length > 0,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("id,full_name,username,avatar_url,is_verified").in("id", ids);
      return Object.fromEntries((data ?? []).map((p) => [p.id, p])) as Record<string, { full_name: string | null; username: string | null; avatar_url: string | null; is_verified: boolean }>;
    },
  });


  if (!open) return null;

  const send = (text = draft) => {
    if (!user) { navigate("/auth"); return; }
    const content = text.trim();
    if (!content) return;
    const full = replyTo ? `↪${replyTo.id}|@${replyTo.name} ${content}` : content;
    addComment.mutate({ targetId, targetKind: "event", content: full }, { onSuccess: () => { setDraft(""); setReplyTo(null); } });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-foreground/40" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className="flex h-[70vh] w-full max-w-md flex-col rounded-t-2xl bg-card animate-in slide-in-from-bottom duration-200">
        <div className="relative flex flex-col items-center border-b border-border py-2">
          <span className="mb-2 h-1 w-10 rounded-full bg-muted-foreground/30" />
          <h2 className="text-sm font-bold text-card-foreground">Comments</h2>
          <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 text-muted-foreground"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3">
          {comments.length === 0 && <p className="pt-10 text-center text-sm text-muted-foreground">No comments yet. Start the conversation.</p>}
          {(() => {
            const parseReply = (t: string) => { const m = /^↪([^|]+)\|(.*)$/s.exec(t || ""); return m ? { parent: m[1], text: m[2] } : null; };
            const tops = comments.filter((c: any) => !parseReply(c.content));
            const kids = (id: string) => comments.filter((c: any) => parseReply(c.content)?.parent === id);
            const ordered: any[] = [];
            tops.forEach((t: any) => { ordered.push(t); kids(t.id).forEach((k: any) => ordered.push({ ...k, _reply: true, content: parseReply(k.content)!.text })); });
            comments.forEach((c: any) => { const r = parseReply(c.content); if (r && !tops.some((t: any) => t.id === r.parent)) ordered.push({ ...c, _reply: true, content: r.text }); });
            return ordered;
          })().map((c: any) => {
            const isLiked = liked.has(c.id);
            const who = people[c.user_id];
            const name = who?.full_name || who?.username || "FindFest user";
            return (
              <div key={c.id} className={`flex gap-3 ${c._reply ? "ml-10" : ""}`}>
                <Avatar className="h-8 w-8">{who?.avatar_url && <AvatarImage src={who.avatar_url} />}<AvatarFallback className="bg-primary/10 text-[10px] font-bold text-primary">{name[0].toUpperCase()}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground"><span className="inline-flex items-center gap-0.5 font-semibold text-card-foreground">{name}<VerifiedBadge className="h-3.5 w-3.5" show={!!who?.is_verified} /></span> · {timeAgo(c.created_at)}</p>
                  <p className="break-words text-sm text-card-foreground"><RichText text={c.content} /></p>
                  <button onClick={() => setReplyTo({ id: c._reply ? (comments.find((x: any) => x.id === c.id)?.content.match(/^↪([^|]+)\|/)?.[1] ?? c.id) : c.id, name })} className="mt-0.5 text-xs font-semibold text-muted-foreground">Reply</button>
                </div>
                <button aria-label="Like comment" className="flex flex-col items-center text-muted-foreground"
                  onClick={() => setLiked((s) => { const n = new Set(s); n.has(c.id) ? n.delete(c.id) : n.add(c.id); return n; })}>
                  <Heart className={`h-4 w-4 ${isLiked ? "fill-destructive text-destructive" : ""}`} />
                  <span className="text-[10px]">{isLiked ? 1 : ""}</span>
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex justify-around border-t border-border px-2 py-2 text-xl">
          {EMOJIS.map((e) => <button key={e} onClick={() => send(e)} className="active:scale-90">{e}</button>)}
        </div>
        {replyTo && (
          <div className="flex items-center justify-between bg-muted px-4 py-1.5 text-xs text-muted-foreground">
            <span>Replying to <span className="font-semibold text-foreground">{replyTo.name}</span></span>
            <button onClick={() => setReplyTo(null)} aria-label="Cancel reply"><X className="h-3.5 w-3.5" /></button>
          </div>
        )}
        <div className="flex items-center gap-2 px-3 pb-4 pt-1">
          <Avatar className="h-8 w-8">
            {profile?.avatar_url && <AvatarImage src={profile.avatar_url} />}
            <AvatarFallback className="bg-primary/10 text-[10px] font-bold text-primary">{(profile?.username || "U")[0].toUpperCase()}</AvatarFallback>
          </Avatar>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder={replyTo ? `Reply to ${replyTo.name}...` : "Add a comment..."} className="flex-1 rounded-full bg-muted px-4 py-2 text-sm outline-none placeholder:text-muted-foreground" />
          <button onClick={() => send()} disabled={!draft.trim()} aria-label="Send" className="text-primary disabled:opacity-40"><Send className="h-5 w-5" /></button>
        </div>
      </div>
    </div>
  );
};

export default CommentsSheet;
