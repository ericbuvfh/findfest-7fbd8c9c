import { Home, Compass, Plus, Search, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Compass, label: "Discovery", path: "/discovery" },
  { icon: Plus, label: "Add", path: "/post" },
  { icon: Search, label: "Explore", path: "/explore" },
  { icon: User, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const hiddenPaths = ["/auth"];
  if (hiddenPaths.some((p) => location.pathname.startsWith(p))) return null;

  const handleNav = (path: string) => {
    if (location.pathname !== path) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    navigate(path);
  };

  return (
    <>
      <nav className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[430px] -translate-x-1/2 rounded-full border border-border/70 bg-card/95 px-2 py-1.5 shadow-lg backdrop-blur-xl safe-area-bottom">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const isPost = item.label === "Add";
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                aria-label={item.label}
                className={`relative flex h-12 w-16 flex-col items-center justify-center gap-0.5 rounded-full transition-all active:scale-90 ${isActive ? "bg-accent text-primary" : "text-muted-foreground hover:bg-muted"}`}
              >
                <item.icon className={`h-5 w-5 ${isPost ? "stroke-[2.5]" : ""}`} fill={isActive && !isPost ? "currentColor" : "none"} />
                <span className={`font-body text-[11px] leading-none tracking-[-0.01em] ${isActive ? "font-semibold" : "font-medium"}`}>{isPost ? "Add" : item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

    </>
  );
};


export default BottomNav;
