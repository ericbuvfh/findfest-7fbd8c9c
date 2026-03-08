import {
  ArrowLeft,
  User,
  Users,
  Share2,
  Settings,
  Lock,
  HelpCircle,
  Info,
  Sparkles,
  UserPlus,
  Moon,
  Globe,
  Database,
  Trash2,
  Crown,
  LogOut,
  ChevronRight,
  LogIn,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";

interface MenuItem {
  icon: any;
  label: string;
  desc?: string;
  action?: () => void;
  danger?: boolean;
  toggle?: boolean;
}

const SettingsPage = () => {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "Guest";
  const username = profile?.username ? `@${profile.username}` : user?.email || "Not signed in";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase();

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  const sections: { title: string; items: MenuItem[] }[] = [
    {
      title: "Account",
      items: [
        { icon: User, label: "Account Center", desc: "View and manage your account" },
        { icon: Users, label: "Switch Account", desc: "Switch to another account" },
        { icon: UserPlus, label: "Add Account", desc: "Sign in to another account" },
        { icon: Share2, label: "Invite Friends", desc: "Share FindFest with friends" },
      ],
    },
    {
      title: "Settings & Privacy",
      items: [
        { icon: Settings, label: "Settings", desc: "Personal details, notifications" },
        { icon: Lock, label: "Password & Security", desc: "Change password, 2FA" },
        { icon: Moon, label: "Dark Mode", desc: "Toggle dark theme", toggle: true },
        { icon: Globe, label: "Language", desc: "English" },
        { icon: Database, label: "Data Saver", desc: "Reduce data usage", toggle: true },
        { icon: Trash2, label: "Clear Space", desc: "Free up storage on device" },
      ],
    },
    {
      title: "More",
      items: [
        { icon: HelpCircle, label: "Help & Support", desc: "Get help with FindFest" },
        { icon: Info, label: "About FindFest", desc: "Learn about our mission" },
        { icon: Sparkles, label: "Fester AI", desc: "AI-powered event assistant" },
        { icon: Crown, label: "Exclusive Events Lounge", desc: "VIP events access" },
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

      {/* User Card */}
      <div
        onClick={() => !user && navigate("/auth")}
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

      {/* Sections */}
      <div className="space-y-5 px-4">
        {sections.map((section, si) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: si * 0.05 }}
          >
            <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground">
              {section.title}
            </p>
            <div className="overflow-hidden rounded-xl bg-card shadow-sm">
              {section.items.map((item, i) => (
                <button
                  key={item.label}
                  className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/50 ${
                    i !== section.items.length - 1 ? "border-b border-border" : ""
                  }`}
                >
                  <item.icon className={`h-5 w-5 ${item.danger ? "text-destructive" : "text-muted-foreground"}`} />
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${item.danger ? "text-destructive" : "text-card-foreground"}`}>
                      {item.label}
                    </p>
                    {item.desc && (
                      <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                    )}
                  </div>
                  {item.toggle ? (
                    <div className="h-5 w-9 rounded-full bg-muted-foreground/20 p-0.5">
                      <div className="h-4 w-4 rounded-full bg-card shadow-sm" />
                    </div>
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        ))}

        {/* Auth action */}
        {user ? (
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/20 py-3.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10"
          >
            <LogOut className="h-4 w-4" />
            Log Out
          </button>
        ) : (
          <button
            onClick={() => navigate("/auth")}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-lg"
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </button>
        )}
      </div>
    </div>
  );
};

export default SettingsPage;
