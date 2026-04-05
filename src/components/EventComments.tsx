import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Send, Trash2, EyeOff } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  is_anonymous?: boolean;
  profile?: { full_name: string | null; avatar_url: string | null; username: string | null };
}

const EventComments = ({ eventId }: { eventId: string }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [longPressId, setLongPressId] = useState<string | null>(null);
  const longPressTimer = { current: null as ReturnType<typeof setTimeout> | null };

  const { data: comments = [], isLoading } = useQuery({
    queryKey: ["comments", eventId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("comments")
        .select("*")
        .eq("event_id", eventId)
        .order("created_at", { ascending: true });
      if (error) throw error;

      const userIds = [...new Set((data ?? []).map((c: any) => c.user_id))];
      let profileMap: Record<string, any> = {};
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, username")
          .in("id", userIds);
        (profiles ?? []).forEach((p: any) => { profileMap[p.id] = p; });
      }

      return (data ?? []).map((c: any) => ({
        ...c,
        profile: profileMap[c.user_id] || null,
      })) as Comment[];
    },
  });

  const addComment = useMutation({
    mutationFn: async ({ content, anonymous }: { content: string; anonymous: boolean }) => {
      const { error } = await supabase
        .from("comments")
        .insert({ event_id: eventId, user_id: user!.id, content, is_anonymous: anonymous } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      setText("");
      queryClient.invalidateQueries({ queryKey: ["comments", eventId] });
    },
  });

  const deleteComment = useMutation({
    mutationFn: async (commentId: string) => {
      const { error } = await supabase.from("comments").delete().eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: () => {
      setLongPressId(null);
      queryClient.invalidateQueries({ queryKey: ["comments", eventId] });
    },
  });

  const handleSubmit = () => {
    if (!text.trim() || !user) return;
    addComment.mutate({ content: text.trim(), anonymous: isAnonymous });
  };

  const handleLongPressStart = useCallback((commentId: string, userId: string) => {
    if (user?.id !== userId) return;
    longPressTimer.current = setTimeout(() => setLongPressId(commentId), 500);
  }, [user]);

  const handleLongPressEnd = useCallback(() => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  }, []);

  return (
    <div className="mt-6">
      <h3 className="text-sm font-semibold text-foreground mb-3">
        Discussion ({comments.length})
      </h3>

      <div className="space-y-3 mb-4">
        {isLoading && <p className="text-xs text-muted-foreground">Loading comments...</p>}
        {!isLoading && comments.length === 0 && (
          <p className="text-xs text-muted-foreground">No comments yet. Be the first to discuss!</p>
        )}
        {comments.map((c) => (
          <div
            key={c.id}
            className="flex gap-2.5 relative"
            onTouchStart={() => handleLongPressStart(c.id, c.user_id)}
            onTouchEnd={handleLongPressEnd}
            onMouseDown={() => handleLongPressStart(c.id, c.user_id)}
            onMouseUp={handleLongPressEnd}
            onMouseLeave={handleLongPressEnd}
          >
            <Avatar className="h-7 w-7 shrink-0">
              {!c.is_anonymous && c.profile?.avatar_url && <AvatarImage src={c.profile.avatar_url} />}
              <AvatarFallback className="bg-primary/10 text-[10px] font-bold text-primary">
                {c.is_anonymous ? "?" : (c.profile?.full_name || c.profile?.username || "U")[0].toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-card-foreground">
                  {c.is_anonymous ? "Anonymous" : (c.profile?.full_name || c.profile?.username || "User")}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{c.content}</p>
            </div>

            {/* Long press delete popup */}
            {longPressId === c.id && user?.id === c.user_id && (
              <div className="absolute -top-8 right-0 z-10 rounded-lg bg-card shadow-lg ring-1 ring-border p-1">
                <button
                  onClick={() => deleteComment.mutate(c.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10 rounded"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {user ? (
        <div className="space-y-2">
          <div className="flex gap-2 items-end">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={isAnonymous ? "Comment anonymously..." : "Add a comment..."}
              className="min-h-[40px] text-xs resize-none"
              rows={1}
            />
            <Button size="icon" onClick={handleSubmit} disabled={!text.trim() || addComment.isPending} className="h-10 w-10 shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} className="h-3.5 w-3.5 accent-primary" />
            <EyeOff className="h-3 w-3 text-muted-foreground" />
            <span className="text-[11px] text-muted-foreground">Post anonymously</span>
          </label>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground text-center py-2">Sign in to join the discussion</p>
      )}
    </div>
  );
};

export default EventComments;
