import { House, Plus, MessageCircle, CircleUserRound } from "lucide-react";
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
  { icon: MessageCircle, label: "Inbox", path: "/inbox", dot: true },
  { icon: CircleUserRound, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  if (location.pathname.startsWith("/auth")) return null;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card safe-area-bottom lg:hidden">
      <div className="mx-auto flex h-14 max-w-[720px] items-center">
        {items.map((item) => {
          const active = location.pathname === item.path;
          const Icon = item.icon;
          if (item.center) {
            return (
              <button key={item.path} onClick={() => navigate(item.path)} aria-label={item.label} className="flex flex-1 justify-center">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary shadow-sm">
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
              className={`relative flex h-full flex-1 flex-col items-center justify-center gap-0.5 ${active ? "text-primary" : "text-muted-foreground"}`}
            >
              <span className={`relative flex h-8 w-14 items-center justify-center rounded-full transition-colors ${active ? "bg-primary/15" : ""}`}>
                <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 1.8} />
                {item.dot && <span className="absolute right-3 top-1 h-2 w-2 rounded-full bg-destructive" />}
              </span>
              <span className="text-[11px] font-semibold leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
