import { Camera } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

interface ProfileHeaderProps {
  displayName: string;
  username: string;
  bio: string;
  avatarUrl?: string | null;
  initials: string;
}

const ProfileHeader = ({ displayName, username, bio, avatarUrl, initials }: ProfileHeaderProps) => (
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
      <button className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary shadow-md">
        <Camera className="h-3.5 w-3.5 text-primary-foreground" />
      </button>
    </div>
    <div className="min-w-0 flex-1">
      <h2 className="font-display text-lg font-bold text-foreground">{displayName}</h2>
      <p className="text-sm text-primary">{username}</p>
      <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{bio}</p>
    </div>
  </div>
);

export default ProfileHeader;
