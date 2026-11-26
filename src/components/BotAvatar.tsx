import { AudioLines, Clapperboard, Gamepad2, Laugh, Radar, Trophy } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getFestBotForCategory } from "@/lib/botProfiles";

const icons = { laugh: Laugh, trophy: Trophy, audio: AudioLines, clapperboard: Clapperboard, gamepad: Gamepad2, radar: Radar };

const BotAvatar = ({ category, className = "h-10 w-10" }: { category?: string; className?: string }) => {
  const bot = getFestBotForCategory(category);
  const Icon = icons[bot.icon];
  return (
    <Avatar className={className}>
      <AvatarFallback className={`${bot.background} ${bot.foreground}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </AvatarFallback>
    </Avatar>
  );
};

export default BotAvatar;