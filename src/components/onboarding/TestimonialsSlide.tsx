import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

const testimonials = [
  {
    text: "FindFest helped me discover 47 events last month! From concerts to small house parties — it's amazing.",
    author: "Sarah M.",
  },
  {
    text: "Real events. Real people. Real moments. I've been discovering places I never knew existed.",
    author: "Kevin O.",
  },
  {
    text: "Finding events has never been this easy. Truly game-changing for event discovery.",
    author: "Amara K.",
  },
];

const TestimonialsSlide = ({ onNext, onBack, onSkip }: Props) => (
  <OnboardingLayout
    step={1}
    totalSteps={8}
    onNext={onNext}
    onBack={onBack}
    onSkip={onSkip}
    nextLabel="Join FindFest"
  >
    <motion.h2
      className="font-display text-2xl font-bold tracking-tight text-foreground"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      People love FindFest
    </motion.h2>
    <p className="mt-1.5 text-[13px] text-muted-foreground">
      See what our community is saying
    </p>

    <div className="mt-6 flex flex-1 flex-col gap-3 overflow-y-auto">
      {testimonials.map((t, i) => (
        <motion.div
          key={i}
          className="rounded-xl border border-border/30 bg-card/5 p-4"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.12, duration: 0.35 }}
        >
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            "{t.text}"
          </p>
          <p className="mt-2.5 text-xs font-semibold text-primary">
            — {t.author}
          </p>
        </motion.div>
      ))}
    </div>
  </OnboardingLayout>
);

export default TestimonialsSlide;
