import { Home, Compass, Plus, Search, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import logoAsset from "@/assets/findfest-compass.png.asset.json";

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
      {/* Mobile bottom bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-card/95 backdrop-blur-xl safe-area-bottom lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around pb-[env(safe-area-inset-bottom)] pt-1.5">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            const isPost = item.label === "Add";
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className={`relative flex flex-col items-center gap-1 px-3 py-2 transition-all active:scale-90 ${
                  isPost ? "-mt-5" : ""
                }`}
              >
                {isPost ? (
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/30 ring-4 ring-background transition-transform active:scale-95">
                    <Plus className="h-7 w-7 text-primary-foreground" />
                  </div>
                ) : (
                  <>
                    <item.icon
                      className={`h-6 w-6 transition-colors ${
                        isActive ? "text-primary" : "text-muted-foreground"
                      }`}
                    />
                    <span
                      className={`text-[11px] font-medium transition-colors ${
                        isActive ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      {item.label}
                    </span>
                    {isActive && (
                      <span className="absolute -top-px left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-primary" />
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop sidebar (Facebook style) */}
      <aside className="fixed left-0 top-0 z-50 hidden h-screen w-60 flex-col gap-1 border-r border-border/60 bg-card/95 px-3 py-6 backdrop-blur-xl lg:flex">
        <div className="mb-4 flex items-center gap-2 px-2">
          <img src={logoAsset.url} alt="" className="h-8 w-8 rounded-lg" />
          <span className="font-display text-xl font-extrabold tracking-tight text-foreground">
            Find<span className="text-primary">Fest</span>
          </span>
        </div>
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const isPost = item.label === "Add";
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                isPost
                  ? "mt-2 bg-primary text-primary-foreground shadow-md shadow-primary/25"
                  : isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <item.icon className="h-6 w-6" />
              <span className="text-sm font-semibold">{isPost ? "Create Post" : item.label}</span>
            </button>
          );
        })}
      </aside>
    </>
  );
};


export default BottomNav;
