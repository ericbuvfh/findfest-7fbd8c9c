import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";
import HomePage from "@/pages/HomePage";
import ExplorePage from "@/pages/ExplorePage";
import PostEvent from "@/pages/PostEvent";
import MapView from "@/pages/MapView";
import ProfilePage from "@/pages/ProfilePage";
import EditProfilePage from "@/pages/EditProfilePage";
import EventDetails from "@/pages/EventDetails";
import Onboarding from "@/pages/Onboarding";
import NotificationsPage from "@/pages/NotificationsPage";
import SettingsPage from "@/pages/SettingsPage";
import AuthPage from "@/pages/AuthPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <div className="mx-auto max-w-md">
            <Routes>
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/" element={
                localStorage.getItem("findfest_onboarded") ? <HomePage /> : <Navigate to="/onboarding" replace />
              } />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/post" element={<PostEvent />} />
              <Route path="/map" element={<MapView />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/edit-profile" element={<EditProfilePage />} />
              <Route path="/event/:id" element={<EventDetails />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            <BottomNav />
          </div>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
