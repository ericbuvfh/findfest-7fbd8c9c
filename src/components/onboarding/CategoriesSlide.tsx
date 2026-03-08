import { useState } from "react";
import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";

interface Props {
  onNext: () => void;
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
        : [...prev, cat]
    );
  };

  return (
    <OnboardingLayout
      step={7}
      totalSteps={8}
      onNext={onNext}
      onBack={onBack}
      showSkip={false}
      disableNext={selected.length < 5}
      nextLabel={selected.length >= 5 ? "Finish & Enter FindFest" : `Select ${5 - selected.length} more`}
    >
      <motion.h1
        className="font-display text-[28px] font-bold leading-tight tracking-tight text-foreground"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        Choose at least 5 categories you love
      </motion.h1>
      <p className="mt-2 text-[13px] text-muted-foreground">
        Pick the types of events you love. This helps us personalize your feed.
      </p>

      <div className="mt-3 text-[11px] font-semibold tracking-wide text-primary">
        {selected.length}/5 selected
      </div>

      <div className="mt-3 flex flex-wrap gap-2 overflow-y-auto pb-4" style={{ maxHeight: "46vh" }}>
        {allCategories.map((cat, i) => {
          const isActive = selected.includes(cat);
          return (
            <motion.button
              key={cat}
              onClick={() => toggle(cat)}
              className={`rounded-full border px-4 py-2 text-[11px] font-medium transition-all ${
                isActive
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/30 text-muted-foreground hover:border-primary/30 hover:text-foreground"
              }`}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.008, duration: 0.15 }}
              whileTap={{ scale: 0.92 }}
            >
              {cat}
            </motion.button>
          );
        })}
      </div>
    </OnboardingLayout>
  );
};

export default CategoriesSlide;
