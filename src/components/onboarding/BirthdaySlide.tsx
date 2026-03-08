import { useState } from "react";
import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";
import { Check } from "lucide-react";

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

const BirthdaySlide = ({ onNext, onBack, onSkip }: Props) => {
  const [birthday, setBirthday] = useState("");

  return (
    <OnboardingLayout
      step={4}
      totalSteps={8}
      onNext={onNext}
      onBack={onBack}
      onSkip={onSkip}
      disableNext={!birthday}
      nextLabel="Next"
    >
      <motion.h1
        className="font-display text-[32px] font-bold tracking-tight text-foreground"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        When's your birthday?
      </motion.h1>
      <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
        We use this to give you better recommendations and to keep certain age-restricted events safe for everyone.
      </p>

      <div className="mt-10">
        <label className="mb-1.5 block text-[11px] font-medium tracking-wide text-muted-foreground">
          Date of Birth
        </label>
        <input
          type="date"
          className="onboarding-input"
          value={birthday}
          onChange={(e) => setBirthday(e.target.value)}
        />
      </div>

      {birthday && (
        <motion.div
          className="mt-8 flex items-center justify-center"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary">
            <Check className="h-5 w-5 text-primary-foreground" />
          </div>
        </motion.div>
      )}
    </OnboardingLayout>
  );
};

export default BirthdaySlide;
