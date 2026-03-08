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
    <div className="flex flex-1 flex-col justify-center -mt-12">
      <motion.h1
        className="font-display text-[32px] font-bold leading-[1.15] tracking-tight text-foreground"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        Discover{" "}
        <span className="text-muted-foreground">more interesting</span>{" "}
        events happening around you
      </motion.h1>

      <motion.a
        href="#"
        className="mt-8 inline-block text-[11px] font-medium tracking-wide underline underline-offset-2 text-primary/40 hover:text-primary/70 transition-colors"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.4 }}
      >
        Tap to learn more · FindFest Docs
      </motion.a>
    </div>
  </OnboardingLayout>
);

export default DiscoverSlide;
