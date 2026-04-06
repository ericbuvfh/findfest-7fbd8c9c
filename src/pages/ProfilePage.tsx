import { Settings, Menu, LogIn, Plus, Ticket } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useMyEvents } from "@/hooks/useEvents";
import { useFavoriteEvents } from "@/hooks/useFavorites";
import ProfileHeader from "@/components/profile/ProfileHeader";
import ProfileStats from "@/components/profile/ProfileStats";
import FavoriteCategories from "@/components/profile/FavoriteCategories";
import ProfileTabs, { type ProfileTab } from "@/components/profile/ProfileTabs";
import EventList from "@/components/profile/EventList";

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, profile, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>("my-events");
  const [showAnalytics, setShowAnalytics] = useState<string | null>(null);

  const { data: myEvents = [] } = useMyEvents(user?.id);
  const { data: savedEvents = [] } = useFavoriteEvents("saved");

  if (!loading && !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6">
        <LogIn className="h-12 w-12 text-primary" />
        <h2 className="font-display text-xl font-bold text-foreground">Sign in to view your profile</h2>
        <button onClick={() => navigate("/auth")} className="rounded-xl bg-primary px-8 py-3 font-display text-sm font-bold text-primary-foreground shadow-lg">Sign In</button>
        <button onClick={() => navigate("/")} className="text-xs text-muted-foreground">Continue as Guest</button>
      </div>
    );
  }

  const displayName = profile?.full_name || user?.email?.split("@")[0] || "User";
  const username = profile?.username ? `@${profile.username}` : user?.email || "";
  const bio = profile?.bio || "No bio yet";
  const favoriteCategories = profile?.favorite_categories || [];
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase();
  const tabEvents = activeTab === "my-events" ? myEvents : activeTab === "favorites" ? savedEvents : activeTab === "tickets" ? [] : [];

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="flex items-center justify-between px-4 py-4">
        <button onClick={() => navigate("/settings")}>
          <Menu className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="font-display text-lg font-bold">Profile</h1>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate("/post")} className="rounded-full bg-primary p-1.5 transition-transform active:scale-90">
            <Plus className="h-4 w-4 text-primary-foreground" />
          </button>
          <button onClick={() => navigate("/settings")}>
            <Settings className="h-5 w-5 text-foreground" />
          </button>
        </div>
      </header>

      <div className="px-4">
        <ProfileHeader displayName={displayName} username={username} bio={bio} avatarUrl={profile?.avatar_url} initials={initials} profile={profile} />
        <ProfileStats eventsCount={myEvents.length} attendedCount={0} favoritesCount={savedEvents.length} />
        <FavoriteCategories categories={favoriteCategories} />
      </div>

      <ProfileTabs activeTab={activeTab} onTabChange={(tab) => { setActiveTab(tab); setShowAnalytics(null); }} />

      <div className="mt-4 px-4">
        {activeTab === "tickets" ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Ticket className="h-12 w-12 text-muted-foreground/30 mb-3" />
            <p className="text-sm font-semibold text-foreground">Your Tickets</p>
            <p className="text-xs text-muted-foreground mt-1">Tickets you purchase will appear here</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <EventList events={tabEvents} activeTab={activeTab} showAnalytics={showAnalytics} onToggleAnalytics={setShowAnalytics} />
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
