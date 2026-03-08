import { useState } from "react";
import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

const NameSlide = ({ onNext, onBack, onSkip }: Props) => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  return (
    <OnboardingLayout
      step={3}
      totalSteps={8}
      onNext={onNext}
      onBack={onBack}
      onSkip={onSkip}
      disableNext={!firstName.trim() || !lastName.trim()}
      nextLabel="Next"
    >
      <motion.h1
        className="font-display text-[32px] font-bold tracking-tight text-foreground"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        What's your name?
      </motion.h1>
      <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
        This helps us set up your profile and display your name on event invitations.
      </p>

      <div className="mt-10 space-y-5">
        <div>
          <label className="mb-1.5 block text-[11px] font-medium tracking-wide text-muted-foreground">
            First Name
          </label>
          <input
            className="onboarding-input"
            placeholder="John"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            autoFocus
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-medium tracking-wide text-muted-foreground">
            Last Name
          </label>
          <input
            className="onboarding-input"
            placeholder="Doe"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </div>
      </div>
    </OnboardingLayout>
  );
};

export default NameSlide;
