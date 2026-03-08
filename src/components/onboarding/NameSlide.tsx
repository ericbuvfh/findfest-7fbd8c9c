import { useState } from "react";
import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";

interface Props {
  onNext: (data: { firstName: string; lastName: string }) => void;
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
      onNext={() => onNext({ firstName, lastName })}
      onBack={onBack}
      onSkip={onSkip}
      disableNext={!firstName.trim() || !lastName.trim()}
      nextLabel="Next"
    >
      <motion.h1
        className="font-display text-4xl font-bold"
        style={{ color: "hsl(0,0%,95%)" }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        What's your name?
      </motion.h1>
      <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
        This helps us set up your profile and display your name on event invitations and listings.
      </p>

      <div className="mt-8 space-y-4">
        <div>
          <label className="mb-1 block text-xs" style={{ color: "hsl(0,0%,50%)" }}>
            First Name
          </label>
          <input
            className="onboarding-input"
            placeholder="John"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs" style={{ color: "hsl(0,0%,50%)" }}>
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
