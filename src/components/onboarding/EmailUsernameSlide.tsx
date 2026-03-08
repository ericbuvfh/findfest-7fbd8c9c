import { useState } from "react";
import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";
import { Check, Loader2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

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
  const [progress, setProgress] = useState(0);

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleEmailNext = () => {
    if (!isValidEmail) return;
    setPhase("verifying");
    setProgress(0);
    // Simulate progress
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          return 100;
        }
        return p + 5;
      });
    }, 80);
    setTimeout(() => {
      clearInterval(interval);
      setProgress(100);
      setPhase("done");
    }, 2000);
    setTimeout(() => setPhase("username"), 3000);
  };

  if (phase === "verifying") {
    return (
      <div className="onboarding-dark flex min-h-screen flex-col items-center justify-center px-8">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex w-full max-w-xs flex-col items-center"
        >
          <Loader2
            className="h-12 w-12 animate-spin"
            style={{ color: "hsl(var(--primary))" }}
          />
          <p className="mt-4 font-display text-lg font-medium" style={{ color: "hsl(0,0%,70%)" }}>
            Verifying your information…
          </p>
          <div className="mt-4 w-full">
            <Progress value={progress} className="h-1.5" />
          </div>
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
            style={{ background: "hsl(var(--primary))" }}
          >
            <Check className="h-10 w-10" style={{ color: "hsl(var(--primary-foreground))" }} />
          </div>
          <p className="mt-4 font-display text-xl font-bold" style={{ color: "hsl(0,0%,95%)" }}>
            All set! ✅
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
        nextLabel="Next"
      >
        <motion.h1
          className="font-display text-4xl font-bold"
          style={{ color: "hsl(0,0%,95%)" }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          Choose your username
        </motion.h1>
        <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
          Pick a unique username — this is how others will find you on FindFest.
        </p>

        <div className="mt-8 space-y-4">
          <div>
            <label className="mb-1 block text-xs" style={{ color: "hsl(0,0%,50%)" }}>
              Username (must be unique)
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
              Display Name (can be real or nickname)
            </label>
            <input
              className="onboarding-input"
              placeholder="John Doe"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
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
      nextLabel="Verify"
    >
      <motion.h1
        className="font-display text-4xl font-bold"
        style={{ color: "hsl(0,0%,95%)" }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        Add your email
      </motion.h1>
      <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
        It must be a valid email. We'll verify your information to keep the community safe.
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
            <motion.div
              className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full"
              style={{ background: "hsl(var(--primary))" }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 400 }}
            >
              <Check className="h-3 w-3" style={{ color: "hsl(var(--primary-foreground))" }} />
            </motion.div>
          )}
        </div>
        {email && !isValidEmail && (
          <p className="mt-1 text-xs" style={{ color: "hsl(var(--destructive))" }}>
            Please enter a valid email address
          </p>
        )}
        {isValidEmail && (
          <motion.p
            className="mt-1 text-xs"
            style={{ color: "hsl(120,60%,50%)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            This email looks good ✓
          </motion.p>
        )}
      </div>
    </OnboardingLayout>
  );
};

export default EmailUsernameSlide;
