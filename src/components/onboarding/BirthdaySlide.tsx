import { useState } from "react";
import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";
import { Check } from "lucide-react";

interface Props {
  onNext: (birthday: string) => void;
  onBack: () => void;
  onSkip: () => void;
}

const BirthdaySlide = ({ onNext, onBack, onSkip }: Props) => {
  const [birthday, setBirthday] = useState("");

  return (
    <OnboardingLayout
      step={4}
      totalSteps={8}
      onNext={() => onNext(birthday)}
      onBack={onBack}
      onSkip={onSkip}
      disableNext={!birthday}
      nextLabel="Next"
    >
      <motion.h1
        className="font-display text-4xl font-bold"
        style={{ color: "hsl(0,0%,95%)" }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        When's your birthday?
      </motion.h1>
      <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
        We use this to give you better recommendations and to keep certain age-restricted events safe for everyone.
      </p>

      <div className="mt-8">
        <label className="mb-1 block text-xs" style={{ color: "hsl(0,0%,50%)" }}>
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
          className="mt-6 flex items-center justify-center"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full"
            style={{ background: "hsl(var(--primary))" }}
          >
            <Check className="h-6 w-6" style={{ color: "hsl(var(--primary-foreground))" }} />
          </div>
        </motion.div>
      )}
    </OnboardingLayout>
  );
};

export default BirthdaySlide;
