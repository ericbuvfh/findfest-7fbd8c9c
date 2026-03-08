import { useState } from "react";
import OnboardingLayout from "./OnboardingLayout";

interface Props {
  onNext: (categories: string[]) => void;
  onBack: () => void;
}

const allCategories = [
  "Music", "Party", "Concert", "Community", "Seminar", "Gaming",
  "Wedding", "Birthday", "Church", "Rap", "Open Mic", "Get-together",
  "Date Night", "Fundraising", "Baby Shower", "Sports", "Festival",
  "Art", "Dance", "Comedy", "Theater", "Film", "Photography",
  "Food & Drink", "Networking", "Tech", "Fashion", "Wellness",
  "Yoga", "Running", "Hiking", "Camping", "BBQ", "Karaoke",
  "Quiz Night", "Book Club", "Poetry", "DJ Night", "Live Band",
  "Carnival", "Cultural", "Holiday", "Charity", "Volunteer",
  "Workshop", "Masterclass", "Retreat", "Beach", "Pool Party", "Rooftop",
];

const CategoriesSlide = ({ onNext, onBack }: Props) => {
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (cat: string) => {
    setSelected((prev) =>
      prev.includes(cat)
        ? prev.filter((c) => c !== cat)
        : prev.length < 5
        ? [...prev, cat]
        : prev
    );
  };

  return (
    <OnboardingLayout
      step={7}
      totalSteps={8}
      onNext={() => onNext(selected)}
      onBack={onBack}
      showSkip={false}
      disableNext={selected.length < 1}
      nextLabel={`Continue (${selected.length}/5)`}
    >
      <h1 className="font-display text-3xl font-bold leading-tight" style={{ color: "hsl(0,0%,95%)" }}>
        Choose up to 5 event categories
      </h1>
      <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
        Pick the types of events you love. This helps us personalize your feed.
      </p>

      <div className="mt-6 flex flex-wrap gap-2 overflow-y-auto pb-4" style={{ maxHeight: "50vh" }}>
        {allCategories.map((cat) => (
          <button
            key={cat}
            onClick={() => toggle(cat)}
            className={selected.includes(cat) ? "category-chip-active" : "category-chip"}
          >
            {cat}
          </button>
        ))}
      </div>
    </OnboardingLayout>
  );
};

export default CategoriesSlide;
