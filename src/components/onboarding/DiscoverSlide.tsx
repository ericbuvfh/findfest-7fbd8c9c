import OnboardingLayout from "./OnboardingLayout";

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
      <h1 className="font-display text-4xl font-bold leading-tight" style={{ color: "hsl(0,0%,95%)" }}>
        discover{" "}
        <span style={{ color: "hsl(0,0%,70%)" }}>more than interesting</span>{" "}
        events happening around you
      </h1>
      <a
        href="#"
        className="mt-6 text-xs underline"
        style={{ color: "hsl(230,70%,65%)", opacity: 0.6 }}
      >
        tap to learn more · docs page
      </a>
    </div>
  </OnboardingLayout>
);

export default DiscoverSlide;
