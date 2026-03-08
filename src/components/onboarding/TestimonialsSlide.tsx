import OnboardingLayout from "./OnboardingLayout";

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

const testimonials = [
  {
    text: "FindFest has great for people. I now find events easily, from concerts to small house parties. It's amazing for discovering what's happening nearby.",
  },
  {
    text: "FindFest is great for people who attend events frequently. It's incredible! Finding events has never been this easy. Truly game-changing for event discovery.",
  },
  {
    text: "FindFest will let you browse through so many hidden gems. From birthday bashes to open mics, I've been discovering places I never knew existed.",
  },
];

const TestimonialsSlide = ({ onNext, onBack, onSkip }: Props) => (
  <OnboardingLayout
    step={1}
    totalSteps={8}
    onNext={onNext}
    onBack={onBack}
    onSkip={onSkip}
    nextLabel="Join us now"
  >
    <div className="flex flex-1 flex-col gap-4 overflow-y-auto">
      {testimonials.map((t, i) => (
        <div
          key={i}
          className="rounded-xl p-4"
          style={{ background: "hsl(220,15%,14%)", border: "1px solid hsl(220,15%,20%)" }}
        >
          <p className="text-sm leading-relaxed" style={{ color: "hsl(0,0%,70%)" }}>
            {t.text}
          </p>
        </div>
      ))}
    </div>
  </OnboardingLayout>
);

export default TestimonialsSlide;
