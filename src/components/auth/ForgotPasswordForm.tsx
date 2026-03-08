import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Mail, ShieldQuestion, Lock, Eye, EyeOff, ArrowLeft, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface Props {
  onBack: () => void;
  error: string;
  setError: (e: string) => void;
}

type Step = "email" | "security" | "reset" | "done";

const ForgotPasswordForm = ({ onBack, error, setError }: Props) => {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [storedAnswer, setStoredAnswer] = useState("");
  const [userId, setUserId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const lookupSecurityQuestion = async () => {
    setLoading(true);
    setError("");
    try {
      // Look up user by email via profiles or auth - we'll use edge function
      // For now, query security_questions joined approach
      // Since we can't query auth.users directly, we look up via a workaround:
      // Try to find the security question by checking profiles with matching emails
      // We'll use the edge function approach
      const { data, error: fetchError } = await supabase.functions.invoke("verify-security-question", {
        body: { action: "lookup", email },
      });
      if (fetchError) throw fetchError;
      if (!data?.question) {
        setError("No security question found for this email. Try another recovery method.");
        return;
      }
      setQuestion(data.question);
      setStoredAnswer(data.answer_hash);
      setUserId(data.user_id);
      setStep("security");
    } catch (err: any) {
      setError(err.message || "Could not find account");
    } finally {
      setLoading(false);
    }
  };

  const verifyAnswer = () => {
    setError("");
    if (answer.toLowerCase().trim() === storedAnswer) {
      setStep("reset");
    } else {
      setError("Incorrect answer. Please try again.");
    }
  };

  const resetPassword = async () => {
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { error: resetError } = await supabase.functions.invoke("verify-security-question", {
        body: { action: "reset", user_id: userId, new_password: newPassword, answer: answer.toLowerCase().trim() },
      });
      if (resetError) throw resetError;
      setStep("done");
    } catch (err: any) {
      setError(err.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  const slideVariants = {
    enter: { opacity: 0, x: 30 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -30 },
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
        <ArrowLeft className="h-3 w-3" /> Back to Sign In
      </button>

      <AnimatePresence mode="wait">
        {step === "email" && (
          <motion.div key="email" variants={slideVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-foreground">Forgot password?</h2>
            <p className="text-xs text-muted-foreground">Enter your email and we'll verify your identity using your security question.</p>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  placeholder="you@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
            <button
              onClick={lookupSecurityQuestion}
              disabled={loading || !email}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Continue
            </button>
          </motion.div>
        )}

        {step === "security" && (
          <motion.div key="security" variants={slideVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-foreground">Security Question</h2>
            <div className="rounded-xl border border-border bg-muted/50 p-4">
              <p className="text-sm font-medium text-foreground">{question}</p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Your Answer</label>
              <div className="relative">
                <ShieldQuestion className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Your answer..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
            <button
              onClick={verifyAnswer}
              disabled={!answer.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40"
            >
              Verify
            </button>
          </motion.div>
        )}

        {step === "reset" && (
          <motion.div key="reset" variants={slideVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-foreground">Set new password</h2>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-10 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              {confirmPassword && newPassword !== confirmPassword && (
                <p className="mt-1 text-xs text-destructive">Passwords don't match</p>
              )}
            </div>
            <button
              onClick={resetPassword}
              disabled={loading || newPassword.length < 6 || newPassword !== confirmPassword}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Reset Password
            </button>
          </motion.div>
        )}

        {step === "done" && (
          <motion.div key="done" variants={slideVariants} initial="enter" animate="center" exit="exit" className="flex flex-col items-center gap-4 py-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary/20">
              <Check className="h-8 w-8 text-secondary" />
            </div>
            <h2 className="font-display text-xl font-bold text-foreground">Password Reset!</h2>
            <p className="text-center text-sm text-muted-foreground">Your password has been updated. You can now sign in.</p>
            <button
              onClick={onBack}
              className="rounded-xl bg-primary px-8 py-3 font-display text-sm font-bold text-primary-foreground shadow-lg"
            >
              Back to Sign In
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ForgotPasswordForm;
