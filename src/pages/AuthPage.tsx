import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Chrome, Github, Phone, Mail, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import logo from "@/assets/findfest-logo.png";

type AuthMode = "signin" | "signup" | "phone";

const AuthPage = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleEmailAuth = async () => {
    setLoading(true);
    setError("");
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        setError("Check your email for a confirmation link!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate("/");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: "google" | "github") => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) setError(error.message);
  };

  const handlePhoneOtp = async () => {
    setLoading(true);
    setError("");
    try {
      if (!otpSent) {
        const { error } = await supabase.auth.signInWithOtp({ phone: phoneNumber });
        if (error) throw error;
        setOtpSent(true);
      } else {
        const { error } = await supabase.auth.verifyOtp({
          phone: phoneNumber,
          token: otp,
          type: "sms",
        });
        if (error) throw error;
        navigate("/");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="font-display text-lg font-bold">
          {mode === "signup" ? "Create Account" : mode === "phone" ? "Phone Sign In" : "Sign In"}
        </h1>
      </header>

      <div className="px-6 pt-4">
        <div className="mb-6 flex items-center justify-center gap-2">
          <img src={logo} alt="FindFest" className="h-10 w-10" />
          <span className="font-display text-xl font-bold text-foreground">FindFest</span>
        </div>

        {/* OAuth buttons */}
        {mode !== "phone" && (
          <div className="mb-6 space-y-3">
            <button
              onClick={() => handleOAuth("google")}
              className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-sm font-medium text-card-foreground transition-colors hover:bg-muted"
            >
              <Chrome className="h-5 w-5 text-primary" />
              Continue with Google
            </button>
            <button
              onClick={() => handleOAuth("github")}
              className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-sm font-medium text-card-foreground transition-colors hover:bg-muted"
            >
              <Github className="h-5 w-5" />
              Continue with GitHub
            </button>
            <button
              onClick={() => setMode("phone")}
              className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-sm font-medium text-card-foreground transition-colors hover:bg-muted"
            >
              <Phone className="h-5 w-5 text-secondary" />
              Continue with Phone
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="h-px flex-1 bg-border" />
            </div>
          </div>
        )}

        {/* Phone OTP */}
        {mode === "phone" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Phone Number</label>
              <input
                type="tel"
                placeholder="+254 712 345 678"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            {otpSent && (
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">OTP Code</label>
                <input
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            )}
            <button
              onClick={handlePhoneOtp}
              disabled={loading || !phoneNumber}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {otpSent ? "Verify OTP" : "Send OTP"}
            </button>
            <button
              onClick={() => { setMode("signin"); setOtpSent(false); }}
              className="w-full text-center text-xs text-primary"
            >
              Back to email sign in
            </button>
          </motion.div>
        )}

        {/* Email form */}
        {mode !== "phone" && (
          <div className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Full Name</label>
                <input
                  type="text"
                  placeholder="Your name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Email</label>
              <input
                type="email"
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-sm text-card-foreground outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            <button
              onClick={handleEmailAuth}
              disabled={loading || !email || !password}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 font-display text-sm font-bold text-primary-foreground shadow-lg disabled:opacity-40"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "signup" ? "Create Account" : "Sign In"}
            </button>

            <p className="text-center text-xs text-muted-foreground">
              {mode === "signin" ? (
                <>
                  Don't have an account?{" "}
                  <button onClick={() => setMode("signup")} className="font-semibold text-primary">
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button onClick={() => setMode("signin")} className="font-semibold text-primary">
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        )}

        {/* Guest */}
        <button
          onClick={() => navigate("/")}
          className="mt-4 w-full rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground"
        >
          Continue as Guest
        </button>
        <p className="mt-1 text-center text-[10px] text-muted-foreground">
          As a Guest, features will be restricted
        </p>

        {error && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`mt-4 rounded-lg p-3 text-center text-xs ${
              error.includes("Check your email")
                ? "bg-accent text-accent-foreground"
                : "bg-destructive/10 text-destructive"
            }`}
          >
            {error}
          </motion.p>
        )}
      </div>
    </div>
  );
};

export default AuthPage;
