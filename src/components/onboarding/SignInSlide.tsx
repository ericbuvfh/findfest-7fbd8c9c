import OnboardingLayout from "./OnboardingLayout";
import { Chrome, Phone, Github } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onGuest: () => void;
}

const SignInSlide = ({ onNext, onBack, onSkip, onGuest }: Props) => {
  const navigate = useNavigate();

  return (
    <OnboardingLayout
      step={2}
      totalSteps={8}
      onNext={onNext}
      onBack={onBack}
      onSkip={onSkip}
      showSkip={false}
      nextLabel="done"
    >
      <div className="flex flex-1 flex-col">
        <h1 className="font-display text-4xl font-bold" style={{ color: "hsl(0,0%,95%)" }}>
          Sign in
        </h1>
        <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
          Sign up seamlessly using your email and start to explore events. You can also use third-party sign-in options.
        </p>

        <div className="mt-8 space-y-3">
          <button
            onClick={() => navigate("/auth")}
            className="flex w-full items-center gap-3 rounded-xl border py-3.5 px-4 text-sm font-medium transition-all"
            style={{ borderColor: "hsl(220,15%,25%)", color: "hsl(0,0%,95%)" }}
          >
            <Chrome className="h-5 w-5" style={{ color: "hsl(24,95%,53%)" }} />
            Google
          </button>

          <button
            onClick={() => navigate("/auth")}
            className="flex w-full items-center gap-3 rounded-xl border py-3.5 px-4 text-sm font-medium transition-all"
            style={{ borderColor: "hsl(220,15%,25%)", color: "hsl(0,0%,95%)" }}
          >
            <Phone className="h-5 w-5" style={{ color: "hsl(120,60%,50%)" }} />
            Phone Number
          </button>

          <button
            onClick={() => navigate("/auth")}
            className="flex w-full items-center gap-3 rounded-xl border py-3.5 px-4 text-sm font-medium transition-all"
            style={{ borderColor: "hsl(220,15%,25%)", color: "hsl(0,0%,95%)" }}
          >
            <Github className="h-5 w-5" style={{ color: "hsl(0,0%,80%)" }} />
            GitHub
          </button>
        </div>

        <button
          onClick={onGuest}
          className="mt-6 w-full rounded-xl border py-3 text-sm font-medium"
          style={{ borderColor: "hsl(220,15%,25%)", color: "hsl(0,0%,70%)" }}
        >
          login as Guest
        </button>
        <p className="mt-2 text-center text-[10px]" style={{ color: "hsl(0,0%,35%)" }}>
          As a Guest, features will be restricted
        </p>
      </div>
    </OnboardingLayout>
  );
};

export default SignInSlide;
