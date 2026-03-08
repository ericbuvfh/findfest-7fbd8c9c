import { useState } from "react";
import OnboardingLayout from "./OnboardingLayout";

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
      nextLabel="done"
    >
      <h1 className="font-display text-4xl font-bold" style={{ color: "hsl(0,0%,95%)" }}>
        Birthday
      </h1>
      <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
        Your age will help us to suggest age-appropriate events and ensure safety. Some events will be restricted to certain age groups.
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
        <div className="mt-6 flex items-center justify-center">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-full"
            style={{ background: "hsl(24,95%,53%)" }}
          >
            <span className="text-2xl" style={{ color: "hsl(0,0%,100%)" }}>✓</span>
          </div>
        </div>
      )}
    </OnboardingLayout>
  );
};

export default BirthdaySlide;
