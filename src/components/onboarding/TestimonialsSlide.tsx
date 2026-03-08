import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

const testimonials = [
  {
    text: "FindFest helped me discover 47 events last month! From concerts to small house parties — it's amazing for finding what's happening nearby.",
    author: "Sarah M.",
  },
  {
    text: "Real events. Real people. Real moments. I've been discovering places I never knew existed — birthday bashes, open mics, rooftop sessions.",
    author: "Kevin O.",
  },
  {
    text: "Finding events has never been this easy. Truly game-changing for event discovery. I can't imagine going back to scrolling through social media.",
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
      className="font-display text-2xl font-bold mb-1"
      style={{ color: "hsl(0,0%,95%)" }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      People love FindFest
    </motion.h2>
    <p className="text-xs mb-5" style={{ color: "hsl(0,0%,50%)" }}>
      See what our community is saying
    </p>

    <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
      {testimonials.map((t, i) => (
        <motion.div
          key={i}
          className="rounded-xl p-4"
          style={{
            background: "hsl(220,15%,14%)",
            border: "1px solid hsl(220,15%,20%)",
          }}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.15, duration: 0.4 }}
        >
          <p className="text-sm leading-relaxed" style={{ color: "hsl(0,0%,70%)" }}>
            "{t.text}"
          </p>
          <p className="mt-2 text-xs font-medium" style={{ color: "hsl(var(--primary))" }}>
            — {t.author}
          </p>
        </motion.div>
      ))}
    </div>
  </OnboardingLayout>
);

export default TestimonialsSlide;
