import { ArrowLeft, Sparkles, Send, Loader2 } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from "react-markdown";
import festerLogo from "@/assets/fester-ai-logo.png";

interface ChatEvent {
  id: string;
  title: string;
  image_url: string | null;
  date: string;
  time: string;
  location: string;
  category: string;
  price: string | null;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  events?: ChatEvent[];
}

const QUICK_PROMPTS = [
  "What events are happening this weekend?",
  "Recommend music events near me",
  "Help me plan an event",
  "What's trending in Nairobi?",
];

const FesterAIPage = () => {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hey! I'm **Fester AI** 🎉 Your personal event assistant for Blaze.\n\nI can help you:\n- 🔍 Find events near you\n- 📅 Plan your outings\n- 🎵 Recommend activities\n- 📝 Help you post events\n\nWhat would you like to know?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    const userMsg: Message = { role: "user", content: msg };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("fester-ai", {
        body: { messages: newMessages.slice(-20).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) })) },
      });

      if (error) throw error;

      const reply = data?.choices?.[0]?.message?.content || data?.reply || "I couldn't process that. Try again!";
      const events: ChatEvent[] = Array.isArray(data?.events) ? data.events : [];
      setMessages((prev) => [...prev, { role: "assistant", content: reply, events }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Oops! I'm having trouble connecting right now. Please try again in a moment." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card/80 backdrop-blur-sm">
        <button onClick={() => navigate(-1)} className="p-1 rounded-lg hover:bg-muted transition-colors">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <div className="flex items-center gap-2.5 flex-1">
          <img src={festerLogo} alt="Fester AI" className="h-9 w-9 rounded-full bg-white object-contain shadow-md" />
          <div>
            <h1 className="font-display text-sm font-bold text-foreground">Fester AI</h1>
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              <p className="text-[10px] text-muted-foreground">Online • AI Event Assistant</p>
            </div>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary to-red-500 mr-2 mt-1 flex-shrink-0">
                <Sparkles className="h-3 w-3 text-white" />
              </div>
            )}
            <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
              msg.role === "user"
                ? "bg-primary text-primary-foreground rounded-br-md"
                : "bg-card text-card-foreground shadow-sm border border-border/50 rounded-bl-md"
            }`}>
              {msg.role === "assistant" ? (
                <>
                  <div className="prose prose-sm dark:prose-invert max-w-none text-sm [&_p]:mb-1 [&_ul]:mb-1 [&_li]:mb-0.5">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                  {msg.events && msg.events.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {msg.events.map((ev) => (
                        <button
                          key={ev.id}
                          onClick={() => navigate(`/event/${ev.id}`)}
                          className="flex w-full gap-2.5 rounded-xl border border-border bg-background p-2 text-left transition-colors hover:bg-muted"
                        >
                          {ev.image_url ? (
                            <img src={ev.image_url} alt={ev.title} className="h-14 w-14 flex-shrink-0 rounded-lg object-cover" />
                          ) : (
                            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-red-500/20">
                              <Sparkles className="h-5 w-5 text-primary" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-foreground">{ev.title}</p>
                            <p className="truncate text-[10px] text-muted-foreground">{ev.date} • {ev.time}</p>
                            <p className="truncate text-[10px] text-muted-foreground">📍 {ev.location}</p>
                            <span className="mt-0.5 inline-block rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-medium text-primary">{ev.price || "Free"}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : msg.content}
            </div>
          </motion.div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary to-red-500 mr-2 flex-shrink-0">
              <Sparkles className="h-3 w-3 text-white" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-card px-4 py-3 shadow-sm border border-border/50">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span className="text-xs text-muted-foreground">Thinking...</span>
            </div>
          </div>
        )}

        {/* Quick prompts - show only when 1 message */}
        {messages.length === 1 && !loading && (
          <div className="pt-2 space-y-2">
            <p className="text-[11px] text-muted-foreground font-medium">Quick questions:</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => sendMessage(p)}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-card-foreground hover:bg-muted transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Input bar */}
      <div className="sticky bottom-0 border-t border-border bg-card px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            placeholder="Ask Fester AI anything..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            maxLength={2000}
            className="flex-1 rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md disabled:opacity-40 transition-opacity"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 text-center text-[9px] text-muted-foreground">
          Fester AI may make mistakes. Verify event details before attending.
        </p>
      </div>
    </div>
  );
};

export default FesterAIPage;
