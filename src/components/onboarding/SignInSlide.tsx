import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";
import { Chrome, Phone, Github } from "lucide-react";

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
  onGuest: () => void;
  onGoogle?: () => void;
}

const SignInSlide = ({ onNext, onBack, onSkip, onGuest, onGoogle }: Props) => {
  const handleGoogle = () => {
    // Google sign-in skips name & email slides
    if (onGoogle) {
      onGoogle();
    } else {
      onNext();
    }
  };

  return (
    <OnboardingLayout
      step={2}
      totalSteps={8}
      onNext={onNext}
      onBack={onBack}
      onSkip={onSkip}
      showSkip={false}
      nextLabel="Continue"
    >
      <div className="flex flex-1 flex-col">
        <motion.h1
          className="font-display text-4xl font-bold"
          style={{ color: "hsl(0,0%,95%)" }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          Join FindFest
        </motion.h1>
        <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
          Create your account to explore events, RSVP, and connect with your community.
        </p>

        <div className="mt-8 space-y-3">
          <motion.button
            onClick={handleGoogle}
            className="flex w-full items-center gap-3 rounded-xl border py-3.5 px-4 text-sm font-medium transition-all active:scale-[0.97]"
            style={{ borderColor: "hsl(220,15%,25%)", color: "hsl(0,0%,95%)" }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            whileHover={{ borderColor: "hsl(var(--primary))" }}
          >
            <Chrome className="h-5 w-5" style={{ color: "hsl(24,95%,53%)" }} />
            Continue with Google
          </motion.button>

          <motion.button
            onClick={onNext}
            className="flex w-full items-center gap-3 rounded-xl border py-3.5 px-4 text-sm font-medium transition-all active:scale-[0.97]"
            style={{ borderColor: "hsl(220,15%,25%)", color: "hsl(0,0%,95%)" }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            whileHover={{ borderColor: "hsl(120,60%,50%)" }}
          >
            <Phone className="h-5 w-5" style={{ color: "hsl(120,60%,50%)" }} />
            Continue with Phone Number
          </motion.button>

          <motion.button
            onClick={onNext}
            className="flex w-full items-center gap-3 rounded-xl border py-3.5 px-4 text-sm font-medium transition-all active:scale-[0.97]"
            style={{ borderColor: "hsl(220,15%,25%)", color: "hsl(0,0%,95%)" }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            whileHover={{ borderColor: "hsl(0,0%,60%)" }}
          >
            <Github className="h-5 w-5" style={{ color: "hsl(0,0%,80%)" }} />
            Continue with GitHub
          </motion.button>
        </div>

        <div className="mt-8 flex flex-col items-center">
          <div className="flex items-center gap-3 w-full mb-4">
            <div className="flex-1 h-px" style={{ background: "hsl(220,15%,20%)" }} />
            <span className="text-[10px] uppercase tracking-wider" style={{ color: "hsl(0,0%,40%)" }}>or</span>
            <div className="flex-1 h-px" style={{ background: "hsl(220,15%,20%)" }} />
          </div>

          <motion.button
            onClick={onGuest}
            className="w-full rounded-xl border py-3 text-sm font-medium transition-all active:scale-[0.97]"
            style={{ borderColor: "hsl(220,15%,25%)", color: "hsl(0,0%,60%)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            Continue as Guest
          </motion.button>
          <p className="mt-2 text-center text-[10px]" style={{ color: "hsl(0,0%,35%)" }}>
            Some features will be restricted in guest mode
          </p>
        </div>
      </div>
    </OnboardingLayout>
  );
};

export default SignInSlide;
