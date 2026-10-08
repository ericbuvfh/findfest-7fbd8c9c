import {
  ArrowLeft, User, Users, Share2, Settings, Lock, HelpCircle,
  Info, Sparkles, UserPlus, Moon, Globe, Database, Trash2,
  Crown, LogOut, ChevronRight, LogIn, Sun, BadgeCheck,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

const SettingsPage = () => {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { toast } = useToast();
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains("dark"));
  const [dataSaver, setDataSaver] = useState(() => localStorage.getItem("findfest_datasaver") === "true");

  const qc = useQueryClient();
  const [verified, setVerified] = useState<boolean>(!!(profile as any)?.is_verified);
  useEffect(() => { setVerified(!!(profile as any)?.is_verified); }, [profile]);
  const toggleVerified = async () => {
    if (!user) { navigate("/auth"); return; }
    const next = !verified;
    setVerified(next);
    const { error } = await supabase.from("profiles").update({ is_verified: next } as never).eq("id", user.id);
    if (error) {
      setVerified(!next);
      toast({ title: "Couldn't update badge", description: error.message, variant: "destructive" });
      return;
    }
    qc.invalidateQueries({ queryKey: ["events"] });
    toast({ title: next ? "Verified badge on" : "Verified badge off" });
  };

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Guest";
  const username = profile?.username ? `@${profile.username}` : user?.email || "Not signed in";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase();

  const toggleDarkMode = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("findfest_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("findfest_theme", "light");
    }
  };

  const toggleDataSaver = () => {
    const next = !dataSaver;
    setDataSaver(next);
    localStorage.setItem("findfest_datasaver", String(next));
    toast({ title: next ? "Data Saver enabled" : "Data Saver disabled" });
  };

  useEffect(() => {
    const saved = localStorage.getItem("findfest_theme");
    if (saved === "dark") {
      document.documentElement.classList.add("dark");
      setDarkMode(true);
    }
  }, []);

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const handleInvite = async () => {
    const url = window.location.origin;
    if (navigator.share) {
      try { await navigator.share({ title: "FindFest", text: "Discover events near you!", url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied to clipboard!" });
    }
  };

  const handleClearSpace = () => {
    const theme = localStorage.getItem("findfest_theme");
    const onboarded = localStorage.getItem("findfest_onboarded");
    localStorage.clear();
    if (theme) localStorage.setItem("findfest_theme", theme);
    if (onboarded) localStorage.setItem("findfest_onboarded", onboarded);
    toast({ title: "Cache cleared", description: "Freed up local storage. App data refreshed." });
  };

  interface MenuItem {
    icon: any;
    label: string;
    desc?: string;
    action?: () => void;
    danger?: boolean;
    toggle?: boolean;
    toggleState?: boolean;
  }

  const sections: { title: string; items: MenuItem[] }[] = [
    {
      title: "Account",
      items: [
        { icon: User, label: "Account Center", desc: "View and manage your account", action: () => user ? navigate("/edit-profile") : navigate("/auth") },
        { icon: Users, label: "Switch Account", desc: "Switch to another account", action: () => { signOut(); navigate("/auth"); } },
        { icon: UserPlus, label: "Add Account", desc: "Sign in to another account", action: () => navigate("/auth") },
        { icon: BadgeCheck, label: "Verified Badge", desc: "Show the blue check on your posts and profile", toggle: true, toggleState: verified, action: toggleVerified },
        { icon: Share2, label: "Invite Friends", desc: "Share FindFest with friends", action: handleInvite },
      ],
    },
    {
      title: "Settings & Privacy",
      items: [
        { icon: Settings, label: "Settings", desc: "Personal details, notifications", action: () => user ? navigate("/edit-profile") : navigate("/auth") },
        { icon: Lock, label: "Password & Security", desc: "Change password, 2FA", action: () => toast({ title: "Password & Security", description: "Use forgot password from sign in to reset." }) },
        { icon: darkMode ? Sun : Moon, label: darkMode ? "Light Mode" : "Dark Mode", desc: "Toggle theme", toggle: true, toggleState: darkMode, action: toggleDarkMode },
        { icon: Globe, label: "Language", desc: "English", action: () => toast({ title: "Language", description: "English is the only supported language." }) },
        { icon: Database, label: "Data Saver", desc: "Reduce data usage", toggle: true, toggleState: dataSaver, action: toggleDataSaver },
        { icon: Trash2, label: "Clear Space", desc: "Free up storage on device", action: handleClearSpace },
      ],
    },
    {
      title: "More",
      items: [
        { icon: HelpCircle, label: "Help & Support", desc: "Get help with FindFest", action: () => navigate("/help") },
        { icon: Info, label: "About FindFest", desc: "Learn about our mission", action: () => navigate("/about") },
        { icon: Sparkles, label: "Fester AI", desc: "AI-powered event assistant", action: () => navigate("/fester-ai") },
        { icon: Crown, label: "Exclusive Events Lounge", desc: "VIP events access", action: () => navigate("/vip") },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="font-display text-xl font-bold">Menu</h1>
      </header>

      <div
        onClick={() => user ? navigate("/edit-profile") : navigate("/auth")}
        className="mx-4 mb-4 flex cursor-pointer items-center gap-3 rounded-xl bg-card p-4 shadow-sm"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted overflow-hidden">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt={displayName} className="h-full w-full object-cover" />
          ) : (
            <span className="font-display text-lg font-bold text-muted-foreground">{initials}</span>
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-card-foreground">{displayName}</p>
          <p className="text-xs text-muted-foreground">{username}</p>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>

      <div className="space-y-5 px-4">
        {sections.map((section, si) => (
          <motion.div key={section.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: si * 0.05 }}>
            <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">{section.title}</p>
            <div className="overflow-hidden rounded-xl bg-card shadow-sm">
              {section.items.map((item, i) => (
                <button
                  key={item.label}
                  onClick={item.action}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/50 ${i !== section.items.length - 1 ? "border-b border-border" : ""}`}
                >
                  <item.icon className={`h-5 w-5 ${item.danger ? "text-destructive" : "text-muted-foreground"}`} />
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${item.danger ? "text-destructive" : "text-card-foreground"}`}>{item.label}</p>
                    {item.desc && <p className="text-[11px] text-muted-foreground">{item.desc}</p>}
                  </div>
                  {item.toggle ? (
                    <div className={`h-5 w-9 rounded-full p-0.5 transition-colors ${item.toggleState ? "bg-primary" : "bg-muted-foreground/20"}`}>
                      <div className={`h-4 w-4 rounded-full bg-card shadow-sm transition-transform ${item.toggleState ? "translate-x-4" : "translate-x-0"}`} />
                    </div>
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        ))}

        {user ? (
          <button onClick={handleLogout} className="flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/20 py-3.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10">
            <LogOut className="h-4 w-4" /> Log Out
          </button>
        ) : (
          <button onClick={() => navigate("/auth")} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg">
            <LogIn className="h-4 w-4" /> Sign In
          </button>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
