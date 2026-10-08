import VerifiedBadge from "@/components/VerifiedBadge";
import { Camera, Edit2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import type { Profile } from "@/contexts/AuthContext";

interface ProfileHeaderProps {
  displayName: string;
  username: string;
  bio: string;
  avatarUrl?: string | null;
  initials: string;
  profile?: Profile | null;
}

const ProfileHeader = ({ displayName, username, bio, avatarUrl, initials, profile }: ProfileHeaderProps) => {
  const navigate = useNavigate();

  const socialLinks = [
    { key: "tiktok_url", icon: "🎵", label: "TikTok" },
    { key: "youtube_url", icon: "📺", label: "YouTube" },
    { key: "facebook_url", icon: "📘", label: "Facebook" },
    { key: "whatsapp", icon: "💬", label: "WhatsApp" },
  ];

  const activeSocials = profile
    ? socialLinks.filter((s) => (profile as any)[s.key])
    : [];

  return (
    <div>
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar className="h-20 w-20">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt={displayName} />
            ) : (
              <AvatarFallback className="bg-muted text-2xl font-bold text-muted-foreground font-display">
                {initials}
              </AvatarFallback>
            )}
          </Avatar>
          <button
            onClick={() => navigate("/edit-profile")}
            className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary shadow-md"
          >
            <Camera className="h-3.5 w-3.5 text-primary-foreground" />
          </button>
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-1 font-display text-lg font-bold text-foreground">{displayName}<VerifiedBadge className="h-5 w-5" show={!!(profile as any)?.is_verified} /></h2>
          <p className="text-sm text-primary">{username}</p>
          <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{bio}</p>
        </div>
        <button
          onClick={() => navigate("/edit-profile")}
          className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Edit2 className="h-3 w-3" />
          Edit
        </button>
      </div>

      {/* Social Links */}
      {activeSocials.length > 0 && (
        <div className="mt-3 flex gap-2">
          {activeSocials.map((s) => {
            const url = (profile as any)[s.key];
            const href = s.key === "whatsapp"
              ? `https://wa.me/${url.replace(/[^0-9+]/g, "")}`
              : url;
            return (
              <a
                key={s.key}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <span>{s.icon}</span>
                {s.label}
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProfileHeader;
