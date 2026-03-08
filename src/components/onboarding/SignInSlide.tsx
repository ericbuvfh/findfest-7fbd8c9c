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
    if (onGoogle) onGoogle();
    else onNext();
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
          className="font-display text-[32px] font-bold tracking-tight text-foreground"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          Join FindFest
        </motion.h1>
        <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
          Create your account to explore events, RSVP, and connect with your community.
        </p>

        <div className="mt-10 space-y-3">
          {[
            { label: "Continue with Google", icon: Chrome, onClick: handleGoogle, iconColor: "text-primary" },
            { label: "Continue with Phone Number", icon: Phone, onClick: onNext, iconColor: "text-green-400" },
            { label: "Continue with GitHub", icon: Github, onClick: onNext, iconColor: "text-muted-foreground" },
          ].map((btn, i) => (
            <motion.button
              key={btn.label}
              onClick={btn.onClick}
              className="flex w-full items-center gap-3.5 rounded-xl border border-border/30 py-3.5 px-4 text-[13px] font-medium text-foreground transition-all active:scale-[0.97] hover:border-primary/40"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.08 }}
            >
              <btn.icon className={`h-5 w-5 ${btn.iconColor}`} />
              {btn.label}
            </motion.button>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center">
          <div className="flex items-center gap-3 w-full mb-4">
            <div className="flex-1 h-px bg-border/30" />
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground/60">or</span>
            <div className="flex-1 h-px bg-border/30" />
          </div>

          <motion.button
            onClick={onGuest}
            className="w-full rounded-xl border border-border/30 py-3 text-[13px] font-medium text-muted-foreground transition-all active:scale-[0.97] hover:text-foreground hover:border-primary/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            Continue as Guest
          </motion.button>
          <p className="mt-2.5 text-center text-[10px] text-muted-foreground/50">
            Some features will be restricted in guest mode
          </p>
        </div>
      </div>
    </OnboardingLayout>
  );
};

export default SignInSlide;
