import { useState } from "react";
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
      disableNext={!firstName.trim()}
      nextLabel="done"
    >
      <h1 className="font-display text-4xl font-bold" style={{ color: "hsl(0,0%,95%)" }}>
        First &amp;
      </h1>
      <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
        Help us with your details to set up your account and display on your event invitations and listings.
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
