import { Home, Compass, Plus, MessageSquare, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const items = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Compass, label: "Explore", path: "/explore", dot: true },
  { icon: Plus, label: "Create", path: "/post", center: true },
  { icon: MessageSquare, label: "Inbox", path: "/inbox" },
  { icon: User, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  if (location.pathname.startsWith("/auth")) return null;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background safe-area-bottom">
      <div className="mx-auto flex h-14 max-w-[720px] items-center">
        {items.map((item) => {
          const active = location.pathname === item.path;
          if (item.center) {
            return (
              <button key={item.path} onClick={() => navigate(item.path)} aria-label={item.label} className="flex flex-1 justify-center">
                <span className="relative flex h-8 w-12 items-center justify-center">
                  <span className="absolute inset-y-0 left-0 w-10 rounded-lg bg-[hsl(var(--brand-cyan))]" />
                  <span className="absolute inset-y-0 right-0 w-10 rounded-lg bg-[hsl(var(--brand-pink))]" />
                  <span className="relative flex h-8 w-10 items-center justify-center rounded-lg bg-foreground">
                    <Plus className="h-5 w-5 text-background" strokeWidth={3} />
                  </span>
                </span>
              </button>
            );
          }
          return (
            <button
              key={item.path}
              onClick={() => { window.scrollTo({ top: 0 }); navigate(item.path); }}
              aria-label={item.label}
              className={`relative flex flex-1 flex-col items-center justify-center gap-1 ${active ? "text-foreground" : "text-muted-foreground"}`}
            >
              <span className="relative">
                <item.icon className="h-6 w-6" strokeWidth={active ? 2.6 : 1.8} fill={active && item.path === "/" ? "currentColor" : "none"} />
                {item.dot && <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-destructive" />}
              </span>
              <span className={`text-[11px] leading-none ${active ? "font-bold" : "font-semibold"}`}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
