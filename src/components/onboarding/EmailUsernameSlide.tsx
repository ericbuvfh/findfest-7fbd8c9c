import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";
import { Check, Loader2 } from "lucide-react";

interface Props {
  onNext: (data: { email: string; username: string; displayName: string }) => void;
  onBack: () => void;
  onSkip: () => void;
}

const EmailUsernameSlide = ({ onNext, onBack, onSkip }: Props) => {
  const [phase, setPhase] = useState<"email" | "verifying" | "done" | "username">("email");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleEmailNext = () => {
    if (!isValidEmail) return;
    setPhase("verifying");
    setTimeout(() => setPhase("done"), 2000);
    setTimeout(() => setPhase("username"), 3000);
  };

  if (phase === "verifying") {
    return (
      <div className="onboarding-dark flex min-h-screen flex-col items-center justify-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex flex-col items-center"
        >
          <Loader2
            className="h-12 w-12 animate-spin"
            style={{ color: "hsl(24,95%,53%)" }}
          />
          <p className="mt-4 font-display text-lg font-medium" style={{ color: "hsl(0,0%,70%)" }}>
            Verifying your information...
          </p>
        </motion.div>
      </div>
    );
  }

  if (phase === "done") {
    return (
      <div className="onboarding-dark flex min-h-screen flex-col items-center justify-center">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="flex flex-col items-center"
        >
          <div
            className="flex h-20 w-20 items-center justify-center rounded-full"
            style={{ background: "hsl(24,95%,53%)" }}
          >
            <Check className="h-10 w-10" style={{ color: "hsl(0,0%,100%)" }} />
          </div>
          <p className="mt-4 font-display text-xl font-bold" style={{ color: "hsl(0,0%,95%)" }}>
            Done!
          </p>
        </motion.div>
      </div>
    );
  }

  if (phase === "username") {
    return (
      <OnboardingLayout
        step={5}
        totalSteps={8}
        onNext={() => onNext({ email, username, displayName })}
        onBack={() => setPhase("email")}
        onSkip={onSkip}
        disableNext={!username.trim()}
        nextLabel="done"
      >
        <h1 className="font-display text-4xl font-bold" style={{ color: "hsl(0,0%,95%)" }}>
          Username
        </h1>
        <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
          Choose a unique username for your profile. Your username is how others will find you.
        </p>

        <div className="mt-8 space-y-4">
          <div>
            <label className="mb-1 block text-xs" style={{ color: "hsl(0,0%,50%)" }}>
              Username
            </label>
            <input
              className="onboarding-input"
              placeholder="@johndoe"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs" style={{ color: "hsl(0,0%,50%)" }}>
              Display Name
            </label>
            <div className="flex items-center gap-3">
              <input
                className="onboarding-input flex-1"
                placeholder="John Doe"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <div
                className="flex h-6 w-10 cursor-pointer items-center rounded-full p-0.5 transition-all"
                style={{ background: displayName ? "hsl(24,95%,53%)" : "hsl(220,15%,25%)" }}
              >
                <div
                  className="h-5 w-5 rounded-full transition-all"
                  style={{
                    background: "hsl(0,0%,100%)",
                    transform: displayName ? "translateX(16px)" : "translateX(0)",
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </OnboardingLayout>
    );
  }

  // Email phase
  return (
    <OnboardingLayout
      step={5}
      totalSteps={8}
      onNext={handleEmailNext}
      onBack={onBack}
      onSkip={onSkip}
      disableNext={!isValidEmail}
      nextLabel="done"
    >
      <h1 className="font-display text-4xl font-bold" style={{ color: "hsl(0,0%,95%)" }}>
        Email
      </h1>
      <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
        Add your email. It must be valid. We'll verify your information to keep the community safe.
      </p>

      <div className="mt-8">
        <label className="mb-1 block text-xs" style={{ color: "hsl(0,0%,50%)" }}>
          Email
        </label>
        <div className="relative">
          <input
            type="email"
            className="onboarding-input"
            placeholder="john@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {isValidEmail && (
            <div
              className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full"
              style={{ background: "hsl(24,95%,53%)" }}
            >
              <Check className="h-3 w-3" style={{ color: "hsl(0,0%,100%)" }} />
            </div>
          )}
        </div>
        {email && !isValidEmail && (
          <p className="mt-1 text-xs" style={{ color: "hsl(0,84%,60%)" }}>
            valid email format required
          </p>
        )}
      </div>
    </OnboardingLayout>
  );
};

export default EmailUsernameSlide;
