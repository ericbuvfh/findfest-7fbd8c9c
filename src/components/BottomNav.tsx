import { Home, Clapperboard, PlusSquare, Search, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Clapperboard, label: "FestVid", path: "/discovery" },
  { icon: PlusSquare, label: "Create", path: "/post" },
  { icon: Search, label: "Explore", path: "/explore" },
  { icon: User, label: "Profile", path: "/profile" },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  if (location.pathname.startsWith("/auth")) return null;

  const handleNav = (path: string) => {
    if (location.pathname !== path) window.scrollTo({ top: 0, behavior: "smooth" });
    navigate(path);
  };

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur-md safe-area-bottom">
      <div className="mx-auto flex h-14 max-w-[720px] items-stretch">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              aria-label={item.label}
              className={`relative flex flex-1 flex-col items-center justify-center gap-1 transition-colors active:bg-muted ${isActive ? "text-primary" : "text-muted-foreground"}`}
            >
              {isActive && <span className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-primary" />}
              <item.icon className="h-6 w-6" strokeWidth={isActive ? 2.4 : 1.8} />
              <span className={`font-body text-[11px] leading-none ${isActive ? "font-bold" : "font-medium"}`}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
