import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Mail, Loader2, Eye, EyeOff, Shield } from "lucide-react";
import { motion } from "framer-motion";

interface Props {
  onForgotPassword: () => void;
  onSwitchToSignup: () => void;
  error: string;
  setError: (e: string) => void;
}

const SignInForm = ({ onForgotPassword, onSwitchToSignup, error, setError }: Props) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  const handleSignIn = async () => {
    if (!agreeTerms) {
      setError("Please agree to the Terms & Conditions to continue.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      navigate("/");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <div className="text-center mb-2">
        <h2 className="font-display text-xl font-bold text-foreground">Welcome Back</h2>
        <p className="text-xs text-muted-foreground mt-1">Sign in to continue discovering events</p>
      </div>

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
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Password</label>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30 pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={agreeTerms}
            onChange={(e) => setAgreeTerms(e.target.checked)}
            className="h-4 w-4 accent-primary rounded"
          />
          <span className="text-[11px] text-muted-foreground">
            I agree to the{" "}
            <button onClick={(e) => { e.preventDefault(); window.open("/about", "_blank"); }} className="text-primary font-semibold">
              Terms & Conditions
            </button>
          </span>
        </label>
        <button onClick={onForgotPassword} className="text-xs font-semibold text-primary">
          Forgot Password?
        </button>
      </div>

      <button
        onClick={handleSignIn}
        disabled={loading || !email || !password}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        Sign In
      </button>

      <p className="text-center text-xs text-muted-foreground">
        Don't have an account?{" "}
        <button onClick={onSwitchToSignup} className="font-semibold text-primary">
          Sign up
        </button>
      </p>
    </motion.div>
  );
};

export default SignInForm;
