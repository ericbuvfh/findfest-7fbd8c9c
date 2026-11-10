import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { startSyncEngine } from "@/lib/syncEngine";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";
import DesktopShell from "@/components/DesktopShell";
import HomePage from "@/pages/HomePage";
import ExplorePage from "@/pages/ExplorePage";
import PostEvent from "@/pages/PostEvent";
import ProfilePage from "@/pages/ProfilePage";
import EditProfilePage from "@/pages/EditProfilePage";
import EventDetails from "@/pages/EventDetails";
import NotificationsPage from "@/pages/NotificationsPage";
import SettingsPage from "@/pages/SettingsPage";
import AuthPage from "@/pages/AuthPage";
import DiscoveryPage from "@/pages/DiscoveryPage";
import MyEventsPage from "@/pages/MyEventsPage";
import VideosPage from "./pages/VideosPage";
import InboxPage from "@/pages/InboxPage";

import HelpSupportPage from "@/pages/HelpSupportPage";
import AboutPage from "@/pages/AboutPage";
import VIPLoungePage from "@/pages/VIPLoungePage";
import TicketPage from "@/pages/TicketPage";
import AdminScrapedEvents from "@/pages/AdminScrapedEvents";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();
startSyncEngine(() => {
  queryClient.invalidateQueries({ queryKey: ["events"] });
  queryClient.invalidateQueries({ queryKey: ["outbox"] });
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <DesktopShell>
          <div className="mx-auto min-h-screen w-full max-w-md bg-card shadow-sm lg:max-w-[680px] lg:bg-transparent lg:shadow-none">
            <div className="mx-auto w-full">
            <Routes>
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/" element={<HomePage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/post" element={<PostEvent />} />
              <Route path="/discovery" element={<DiscoveryPage />} />
              <Route path="/inbox" element={<InboxPage />} />
              <Route path="/videos" element={<VideosPage />} />
              <Route path="/my-events" element={<MyEventsPage />} />
              <Route path="/live" element={<Navigate to="/my-events" replace />} />

              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/edit-profile" element={<EditProfilePage />} />
              <Route path="/event/:id" element={<EventDetails />} />
              <Route path="/event/:id/ticket" element={<TicketPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/help" element={<HelpSupportPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/vip" element={<VIPLoungePage />} />
              <Route path="/admin/scraped" element={<AdminScrapedEvents />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </div>
            <BottomNav />
          </div>
          </DesktopShell>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
