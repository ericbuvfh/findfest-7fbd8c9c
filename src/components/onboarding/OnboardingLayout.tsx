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
      <div className="flex items-center justify-between px-5 pt-5">
        {showBack && onBack ? (
          <button onClick={onBack} className="p-1">
            <ArrowLeft className="h-5 w-5" style={{ color: "hsl(0,0%,70%)" }} />
          </button>
        ) : (
          <div className="w-7" />
        )}
        {showSkip && onSkip && (
          <button
            onClick={onSkip}
            className="text-xs font-medium"
            style={{ color: "hsl(0,0%,50%)" }}
          >
            Skip
          </button>
        )}
      </div>

      {/* Progress dots */}
      <div className="flex justify-center gap-1.5 px-5 pt-4">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div
            key={i}
            className="h-1 flex-1 rounded-full transition-all duration-300"
            style={{
              background:
                i <= step ? "hsl(24,95%,53%)" : "hsl(220,15%,20%)",
            }}
          />
        ))}
      </div>

      {/* Content */}
      <motion.div
        key={step}
        className="flex flex-1 flex-col px-6 pt-8"
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -30 }}
        transition={{ duration: 0.3 }}
      >
        {children}
      </motion.div>

      {/* Bottom buttons */}
      <div className="flex gap-3 px-6 pb-10">
        {showBack && onBack && (
          <button onClick={onBack} className="onboarding-btn-outline flex-1">
            back
          </button>
        )}
        <button
          onClick={onNext}
          disabled={disableNext}
          className="onboarding-btn-primary flex-1 disabled:opacity-40"
        >
          {nextLabel}
        </button>
      </div>
    </div>
  );
};

export default OnboardingLayout;
