import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

interface OnboardingLayoutProps {
  children: React.ReactNode;
  step: number;
  totalSteps: number;
  onNext: () => void;
  onBack?: () => void;
  onSkip?: () => void;
  nextLabel?: string;
  showBack?: boolean;
  showSkip?: boolean;
  disableNext?: boolean;
}

const OnboardingLayout = ({
  children,
  step,
  totalSteps,
  onNext,
  onBack,
  onSkip,
  nextLabel = "Next",
  showBack = true,
  showSkip = true,
  disableNext = false,
}: OnboardingLayoutProps) => {
  return (
    <div className="onboarding-dark flex min-h-screen flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 pt-6 pb-2">
        {showBack && onBack ? (
          <button onClick={onBack} className="p-1.5 -ml-1.5 rounded-lg transition-colors hover:bg-white/5">
            <ArrowLeft className="h-5 w-5 text-muted-foreground" />
          </button>
        ) : (
          <div className="w-8" />
        )}
        {showSkip && onSkip && (
          <button
            onClick={onSkip}
            className="text-xs font-medium tracking-wide text-muted-foreground transition-colors hover:text-foreground"
          >
            Skip
          </button>
        )}
      </div>

      {/* Progress bar */}
      <div className="flex gap-1.5 px-6 pt-3 pb-1">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div
            key={i}
            className="h-[3px] flex-1 rounded-full transition-all duration-500"
            style={{
              background: i <= step
                ? "hsl(var(--primary))"
                : "hsl(220 15% 18%)",
            }}
          />
        ))}
      </div>

      {/* Content */}
      <motion.div
        key={step}
        className="flex flex-1 flex-col px-6 pt-8 pb-4"
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -24 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        {children}
      </motion.div>

      {/* Bottom buttons */}
      <div className="flex gap-3 px-6 pb-10 pt-2">
        {showBack && onBack && (
          <button onClick={onBack} className="onboarding-btn-outline flex-1">
            Back
          </button>
        )}
        <button
          onClick={onNext}
          disabled={disableNext}
          className="onboarding-btn-primary flex-1 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {nextLabel}
        </button>
      </div>
    </div>
  );
};

export default OnboardingLayout;
