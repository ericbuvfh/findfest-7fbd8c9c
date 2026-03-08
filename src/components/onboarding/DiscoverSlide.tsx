import OnboardingLayout from "./OnboardingLayout";
import { motion } from "framer-motion";

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

const DiscoverSlide = ({ onNext, onBack, onSkip }: Props) => (
  <OnboardingLayout
    step={0}
    totalSteps={8}
    onNext={onNext}
    onBack={onBack}
    onSkip={onSkip}
    showBack={false}
  >
    <div className="flex flex-1 flex-col justify-center">
      <motion.h1
        className="font-display text-4xl font-bold leading-tight"
        style={{ color: "hsl(0,0%,95%)" }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        Discover{" "}
        <span style={{ color: "hsl(0,0%,60%)" }}>more interesting</span>{" "}
        events happening around you
      </motion.h1>

      <motion.a
        href="#"
        className="mt-6 inline-block text-xs underline"
        style={{ color: "hsl(230,70%,65%)", opacity: 0.5 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ delay: 0.6, duration: 0.4 }}
        whileHover={{ opacity: 1 }}
      >
        Tap to learn more · FindFest Docs
      </motion.a>
    </div>
  </OnboardingLayout>
);

export default DiscoverSlide;
