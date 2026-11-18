import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Loader2, Eye, EyeOff, User, Mail, Phone, Lock, ShieldQuestion, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const SECURITY_QUESTIONS = [
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your mother's maiden name?",
  "What was the name of your first school?",
  "What is your favorite movie?",
  "What was your childhood nickname?",
  "What street did you grow up on?",
  "What is your favorite book?",
];

interface Props {
  onSwitchToSignin: () => void;
  error: string;
  setError: (e: string) => void;
}

type Step = "name" | "email" | "phone" | "password" | "security";

const SignUpForm = ({ onSwitchToSignin, error, setError }: Props) => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("name");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [securityQuestion, setSecurityQuestion] = useState(SECURITY_QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const steps: Step[] = ["name", "email", "phone", "password", "security"];
  const currentIndex = steps.indexOf(step);

  const canProceed = () => {
    switch (step) {
      case "name": return firstName.trim() && lastName.trim();
      case "email": return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      case "phone": return true; // optional
      case "password": return password.length >= 6 && password === confirmPassword;
      case "security": return securityAnswer.trim().length >= 2;
    }
  };

  const next = () => {
    setError("");
    const i = currentIndex;
    if (i < steps.length - 1) setStep(steps[i + 1]);
  };

  const back = () => {
    setError("");
    const i = currentIndex;
    if (i > 0) setStep(steps[i - 1]);
  };

  const handleSignUp = async () => {
    setLoading(true);
    setError("");
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: `${firstName} ${lastName}`,
            phone,
          },
          emailRedirectTo: window.location.origin,
        },
      });
      if (signUpError) throw signUpError;

      // Store security question
      if (data.user) {
        const { error: sqError } = await supabase.functions.invoke("verify-security-question", {
          body: { action: "setup", question: securityQuestion, answer: securityAnswer },
        });
        if (sqError) console.error("Security question save error:", sqError);
      }

      // Update profile with phone
      if (data.user && phone) {
        await supabase.from("profiles").update({ phone }).eq("id", data.user.id);
      }

      if (data.session) {
        navigate("/", { replace: true });
        return;
      }
      // Fallback: no session returned, try signing in directly.
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      navigate("/", { replace: true });
    } catch (err: any) {
      setError(err.message);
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
      {/* Progress */}
      <div className="flex items-center gap-1.5 mb-2">
        {steps.map((s, i) => (
          <div
            key={s}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i <= currentIndex ? "bg-primary" : "bg-border"
            }`}
          />
        ))}
      </div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
        Step {currentIndex + 1} of {steps.length}
      </p>

      <AnimatePresence mode="wait">
        {step === "name" && (
          <motion.div key="name" variants={slideVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-foreground">What's your name?</h2>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">First Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="John"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Last Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Doe"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          </motion.div>
        )}

        {step === "email" && (
          <motion.div key="email" variants={slideVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-foreground">What's your email?</h2>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Email Address</label>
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
              {email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && (
                <p className="mt-1 flex items-center gap-1 text-xs text-secondary">
                  <Check className="h-3 w-3" /> This email looks good
                </p>
              )}
            </div>
          </motion.div>
        )}

        {step === "phone" && (
          <motion.div key="phone" variants={slideVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-foreground">Phone number</h2>
            <p className="text-xs text-muted-foreground">Optional — only used if we need to contact you.</p>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="tel"
                  placeholder="+254 712 345 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          </motion.div>
        )}

        {step === "password" && (
          <motion.div key="password" variants={slideVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-foreground">Create a password</h2>
            <button
              type="button"
              onClick={() => {
                const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*";
                let pw = "";
                for (let i = 0; i < 14; i++) pw += chars[Math.floor(Math.random() * chars.length)];
                setPassword(pw);
                setConfirmPassword(pw);
                setShowPassword(true);
                setShowConfirm(true);
              }}
              className="text-[11px] font-semibold text-primary hover:underline"
            >
              🔐 Suggest a strong password
            </button>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-10 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {password && (
                <div className="mt-1 flex gap-1">
                  {[1,2,3,4].map(i => (
                    <div key={i} className={`h-1 flex-1 rounded-full ${password.length >= i * 3 ? "bg-primary" : "bg-border"}`} />
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showConfirm ? "text" : "password"}
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-10 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {confirmPassword && password !== confirmPassword && (
                <p className="mt-1 text-xs text-destructive">Passwords don't match</p>
              )}
              {confirmPassword && password === confirmPassword && password.length >= 6 && (
                <p className="mt-1 flex items-center gap-1 text-xs text-secondary">
                  <Check className="h-3 w-3" /> Passwords match
                </p>
              )}
            </div>
          </motion.div>
        )}

        {step === "security" && (
          <motion.div key="security" variants={slideVariants} initial="enter" animate="center" exit="exit" className="space-y-4">
            <h2 className="font-display text-xl font-bold text-foreground">Security question</h2>
            <p className="text-xs text-muted-foreground">This will be used to recover your password if you forget it.</p>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Choose a question</label>
              <select
                value={securityQuestion}
                onChange={(e) => setSecurityQuestion(e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
              >
                {SECURITY_QUESTIONS.map(q => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Your Answer</label>
              <div className="relative">
                <ShieldQuestion className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Your answer..."
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card pl-10 pr-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex gap-3 pt-2">
        {currentIndex > 0 && (
          <button
            onClick={back}
            className="flex items-center gap-1 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        )}
        {step !== "security" ? (
          <button
            onClick={next}
            disabled={!canProceed()}
            className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary py-3 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40"
          >
            Next <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={handleSignUp}
            disabled={loading || !canProceed()}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Account
          </button>
        )}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Already have an account?{" "}
        <button onClick={onSwitchToSignin} className="font-semibold text-primary">
          Sign in
        </button>
      </p>
    </div>
  );
};

export default SignUpForm;
