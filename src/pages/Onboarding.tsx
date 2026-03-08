import { useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/findfest-logo.png";

const slides = [
  {
    title: "Welcome to",
    highlight: "FindFest",
    subtitle: "Where no event is too small or too big",
  },
  {
    title: "Discover more than interesting",
    highlight: "events",
    subtitle: "happening around you",
  },
  {
    title: "Find events that match",
    highlight: "your vibe",
    subtitle: "From house parties to seminars, we've got you covered",
  },
];

const Onboarding = () => {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();

  const next = () => {
    if (step < slides.length - 1) setStep(step + 1);
    else navigate("/");
  };

  return (
    <div className="flex min-h-screen flex-col bg-foreground text-background">
      {/* Skip */}
      <div className="flex justify-end px-6 pt-6">
        <button
          onClick={() => navigate("/")}
          className="text-sm text-muted-foreground hover:text-background"
        >
          Skip
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        {step === 0 && (
          <img
            src={logo}
            alt="FindFest"
            className="mb-8 h-20 w-20 animate-fade-in"
          />
        )}

        <h1 className="animate-fade-in font-display text-4xl font-bold leading-tight">
          {slides[step].title}{" "}
          <span className="text-gradient-warm bg-clip-text" style={{
            background: "linear-gradient(135deg, hsl(24, 95%, 53%), hsl(30, 100%, 65%))",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent"
          }}>
            {slides[step].highlight}
          </span>
        </h1>

        <p className="mt-4 animate-fade-in text-sm text-muted-foreground">
          {slides[step].subtitle}
        </p>

        {step === 1 && (
          <p className="mt-2 text-xs text-primary/60">
            Tap to learn more · docs page
          </p>
        )}
      </div>

      {/* Dots */}
      <div className="flex justify-center gap-2 pb-4">
        {slides.map((_, i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-all ${
              i === step ? "w-6 bg-primary" : "w-2 bg-muted-foreground/30"
            }`}
          />
        ))}
      </div>

      {/* Buttons */}
      <div className="flex gap-3 px-8 pb-12">
        {step > 0 && (
          <button
            onClick={() => setStep(step - 1)}
            className="flex-1 rounded-xl border border-border py-3 font-display font-semibold text-background transition-colors"
          >
            Back
          </button>
        )}
        <button
          onClick={next}
          className="flex-1 rounded-xl bg-primary py-3 font-display font-semibold text-primary-foreground transition-all hover:opacity-90"
        >
          {step === slides.length - 1 ? "Get Started" : "Next"}
        </button>
      </div>
    </div>
  );
};

export default Onboarding;
