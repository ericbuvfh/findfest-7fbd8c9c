import { Home, Flame, Plus, Clapperboard, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Flame, label: "Explore", path: "/explore" },
  { icon: Plus, label: "Post", path: "/post" },
  { icon: Clapperboard, label: "Highlights", path: "/live" },
  { icon: User, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const hiddenPaths = ["/auth", "/live"];
  if (hiddenPaths.some((p) => location.pathname.startsWith(p))) return null;

  const handleNav = (path: string) => {
    if (location.pathname !== path) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    navigate(path);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-card/95 backdrop-blur-xl safe-area-bottom">
      <div className="mx-auto flex max-w-md lg:max-w-6xl items-center justify-around pb-[env(safe-area-inset-bottom)] pt-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const isPost = item.label === "Post";
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 transition-all active:scale-90 ${
                isPost ? "-mt-5" : ""
              }`}
            >
              {isPost ? (
                <div className="flex h-13 w-13 items-center justify-center rounded-full bg-primary shadow-lg shadow-primary/30 ring-4 ring-background transition-transform active:scale-95">
                  <Plus className="h-6 w-6 text-primary-foreground" />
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
