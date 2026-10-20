import { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, House, PlaySquare, CalendarDays, Users, Bell, MessageCircle, Bookmark, Settings, Plus, Store, Clock } from "lucide-react";
import { NetMark } from "@/components/NetLogo";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const tabs = [
  { icon: House, path: "/", label: "Home" },
  { icon: PlaySquare, path: "/discovery", label: "FestVid" },
  { icon: CalendarDays, path: "/my-events", label: "Events" },
  { icon: Users, path: "/explore", label: "Explore" },
];

const left = [
  { icon: Users, label: "Explore", path: "/explore" },
  { icon: MessageCircle, label: "Messenger", path: "/inbox" },
  { icon: PlaySquare, label: "FestVid", path: "/discovery" },
  { icon: CalendarDays, label: "My Events", path: "/my-events" },
  { icon: Store, label: "VIP Lounge", path: "/vip" },
  { icon: Bookmark, label: "Saved", path: "/profile" },
  { icon: Clock, label: "Notifications", path: "/notifications" },
  { icon: Settings, label: "Settings", path: "/settings" },
];

/** Facebook-style desktop frame: blue-accent top bar + left/right sidebars (lg screens only). */
const DesktopShell = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const auth = useAuth() as any;
  const profile = auth?.profile;
  const name = profile?.full_name || "Your profile";
  if (pathname.startsWith("/auth")) return <>{children}</>;

  const avatar = (cls: string) => (
    <Avatar className={cls}>
      {profile?.avatar_url && <AvatarImage src={profile.avatar_url} />}
      <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{name[0]?.toUpperCase()}</AvatarFallback>
    </Avatar>
  );

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 hidden h-14 items-center border-b border-border bg-card px-4 shadow-sm lg:flex">
        <div className="flex w-[300px] items-center gap-2">
          <button onClick={() => navigate("/")} aria-label="FindFest home"><NetMark className="h-10 w-10 rounded-full" /></button>
          <label className="flex h-10 flex-1 items-center gap-2 rounded-full bg-secondary px-3 text-muted-foreground">
            <Search className="h-4 w-4" />
            <input placeholder="Search FindFest" className="w-full bg-transparent text-[15px] outline-none" onKeyDown={(e) => e.key === "Enter" && navigate("/explore")} />
          </label>
        </div>
        <nav className="flex flex-1 justify-center gap-2">
          {tabs.map((t) => {
            const active = pathname === t.path;
            return (
              <button key={t.path} onClick={() => navigate(t.path)} aria-label={t.label}
                className={`relative flex h-14 w-28 items-center justify-center ${active ? "text-primary" : "text-muted-foreground hover:bg-secondary rounded-lg"}`}>
                <t.icon className="h-6 w-6" strokeWidth={active ? 2.4 : 1.9} />
                {active && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-t bg-primary" />}
              </button>
            );
          })}
        </nav>
        <div className="flex w-[300px] items-center justify-end gap-2">
          <button onClick={() => navigate("/profile")} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-secondary">
            {avatar("h-7 w-7")}<span className="text-[15px] font-semibold">{name.split(" ")[0]}</span>
          </button>
          {[{ i: Plus, p: "/post", l: "Create" }, { i: MessageCircle, p: "/inbox", l: "Messenger" }, { i: Bell, p: "/notifications", l: "Notifications" }].map(({ i: I, p, l }) => (
            <button key={p} onClick={() => navigate(p)} aria-label={l} className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-muted">
              <I className="h-5 w-5" />
            </button>
          ))}
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-14 hidden w-[300px] overflow-y-auto p-2 xl:block">
        <button onClick={() => navigate("/profile")} className="flex w-full items-center gap-3 rounded-lg p-2 text-[15px] font-semibold hover:bg-secondary">
          {avatar("h-9 w-9")}{name}
        </button>
        {left.map((l) => (
          <button key={l.label} onClick={() => navigate(l.path)} className="flex w-full items-center gap-3 rounded-lg p-2 text-[15px] font-medium hover:bg-secondary">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-primary"><l.icon className="h-5 w-5" /></span>
            {l.label}
          </button>
        ))}
        <p className="px-2 pt-4 text-xs text-muted-foreground">Privacy · Terms · About · FindFest © 2026</p>
      </aside>

      <aside className="fixed bottom-0 right-0 top-14 hidden w-[300px] overflow-y-auto p-3 xl:block">
        <div className="rounded-lg bg-card p-3 shadow-sm">
          <p className="mb-2 text-[17px] font-semibold text-muted-foreground">Your page</p>
          <div className="flex items-center gap-3">
            <NetMark className="h-12 w-12" />
            <div><p className="font-semibold">FindFest</p><p className="text-xs text-muted-foreground">Share events with friends</p></div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-1 text-center text-xs text-muted-foreground">
            <button onClick={() => navigate("/post")} className="rounded-md p-2 hover:bg-secondary">Publish</button>
            <button onClick={() => navigate("/post")} className="rounded-md p-2 hover:bg-secondary">Photo</button>
            <button onClick={() => navigate("/inbox")} className="rounded-md p-2 hover:bg-secondary">Invite</button>
          </div>
        </div>
        <p className="mt-4 px-1 text-[17px] font-semibold text-muted-foreground">Contacts</p>
        <button onClick={() => navigate("/inbox")} className="mt-1 flex w-full items-center gap-3 rounded-lg p-2 text-[15px] hover:bg-secondary">
          <MessageCircle className="h-5 w-5 text-primary" /> Open Messenger
        </button>
      </aside>

      <div className="lg:pt-14">{children}</div>
    </>
  );
};

export default DesktopShell;
