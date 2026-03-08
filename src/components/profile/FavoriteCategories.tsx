import { Plus } from "lucide-react";

interface FavoriteCategoriesProps {
  categories: string[];
}

const categoryEmojis: Record<string, string> = {
  Music: "🎵", Sports: "⚽", Art: "🎨", Food: "🍔", Tech: "💻",
  Fashion: "👗", Business: "💼", Health: "🏥", Education: "📚", Travel: "✈️",
  Comedy: "😂", Film: "🎬", Gaming: "🎮", Fitness: "🏋️", Networking: "🤝",
  Photography: "📷", Dance: "💃", Theater: "🎭", Charity: "❤️", Nightlife: "🌙",
};

const FavoriteCategories = ({ categories }: FavoriteCategoriesProps) => {
  if (!categories.length) return null;

  return (
    <div className="mt-4 flex gap-3 overflow-x-auto hide-scrollbar">
      {categories.map((cat) => (
        <div key={cat} className="flex flex-col items-center gap-1">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-primary bg-primary/10 ring-2 ring-primary/20">
            <span className="text-lg">{categoryEmojis[cat] || "📌"}</span>
          </div>
          <span className="text-[10px] font-medium text-muted-foreground max-w-[60px] truncate">{cat}</span>
        </div>
      ))}
      <div className="flex flex-col items-center gap-1">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/30">
          <Plus className="h-5 w-5 text-muted-foreground" />
        </div>
        <span className="text-[10px] text-muted-foreground">Add</span>
      </div>
    </div>
  );
};

export default FavoriteCategories;
