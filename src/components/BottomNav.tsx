import { House, Plus, Clapperboard, CircleUserRound } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const FourCircles = ({ className, strokeWidth = 2 }: { className?: string; strokeWidth?: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} className={className} aria-hidden>
    <circle cx="7" cy="7" r="3.6" />
    <circle cx="17" cy="7" r="3.6" />
    <circle cx="7" cy="17" r="3.6" />
    <circle cx="17" cy="17" r="3.6" />
  </svg>
);

const items = [
  { icon: House, label: "Home", path: "/" },
  { icon: FourCircles, label: "Explore", path: "/explore" },
  { icon: Plus, label: "Create", path: "/post", center: true },
  { icon: Clapperboard, label: "Videos", path: "/videos", dot: false },
  { icon: CircleUserRound, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  if (location.pathname.startsWith("/auth") || location.pathname === "/videos") return null;

  return (
    <nav className="fixed inset-x-3 bottom-3 z-50 rounded-[26px] border border-border bg-card/90 shadow-2xl backdrop-blur-xl safe-area-bottom lg:hidden">
      <div className="mx-auto flex h-16 max-w-[720px] items-center px-1">
        {items.map((item) => {
          const active = location.pathname === item.path;
          const Icon = item.icon;
          if (item.center) {
            return (
              <button key={item.path} onClick={() => navigate(item.path)} aria-label={item.label} className="flex flex-1 justify-center">
                <span
                  className="flex h-12 w-12 -translate-y-3 items-center justify-center rounded-2xl shadow-lg ring-4 ring-background transition-transform active:scale-95"
                  style={{ background: "linear-gradient(135deg, hsl(350 82% 50%), hsl(22 100% 52%))" }}
                >
                  <Plus className="h-6 w-6 text-primary-foreground" strokeWidth={2.8} />
                </span>
              </button>
            );
          }
          return (
            <button
              key={item.path}
              onClick={() => { window.scrollTo({ top: 0 }); navigate(item.path); }}
              aria-label={item.label}
              className={`relative flex h-full flex-1 flex-col items-center justify-center gap-1 transition-colors ${active ? "text-primary" : "text-muted-foreground"}`}
            >
              <span className="relative">
                <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 1.8} />
                {item.dot && <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-destructive" />}
              </span>
              <span className={`h-1 w-5 rounded-full transition-all ${active ? "" : "opacity-0"}`}
                style={{ background: "linear-gradient(90deg, hsl(350 82% 50%), hsl(22 100% 52%))" }} />
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
