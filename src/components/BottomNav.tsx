import { Home, Flame, Radio, Map, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Flame, label: "Explore", path: "/explore" },
  { icon: Radio, label: "Live", path: "/live" },
  { icon: Map, label: "Map", path: "/map" },
  { icon: User, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const hiddenPaths = ["/auth", "/live"];
  if (hiddenPaths.some((p) => location.pathname.startsWith(p))) return null;

  const handleNav = (path: string) => {
    if (path !== "/live" && location.pathname !== path) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    navigate(path);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-card/95 backdrop-blur-xl safe-area-bottom">
      <div className="mx-auto flex max-w-md lg:max-w-6xl items-center justify-around pb-[env(safe-area-inset-bottom)] pt-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const isLive = item.label === "Live";
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 transition-all active:scale-90 ${
                isLive ? "-mt-5" : ""
              }`}
            >
              {isLive ? (
                <div className="flex h-13 w-13 items-center justify-center rounded-full bg-destructive shadow-lg shadow-destructive/30 ring-4 ring-background transition-transform active:scale-95">
                  <Radio className="h-6 w-6 text-destructive-foreground" />
                </div>
              ) : (
                <>
                  <item.icon
                    className={`h-5 w-5 transition-colors ${
                      isActive ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <span
                    className={`text-[10px] font-medium transition-colors ${
                      isActive ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {item.label}
                  </span>
                  {isActive && (
                    <span className="absolute -top-px left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-primary" />
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
