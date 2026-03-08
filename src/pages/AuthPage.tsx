import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Chrome, Github, Phone } from "lucide-react";
import { motion } from "framer-motion";
import logo from "@/assets/findfest-logo.png";
import SignInForm from "@/components/auth/SignInForm";
import SignUpForm from "@/components/auth/SignUpForm";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

type AuthMode = "signin" | "signup" | "forgot" | "phone";

const AuthPage = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [error, setError] = useState("");

  const handleOAuth = async (provider: "google" | "github") => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (error) setError(error.message);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center gap-3 px-4 py-4">
        <button onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <h1 className="font-display text-lg font-bold text-foreground">
          {mode === "signup" ? "Create Account" : mode === "forgot" ? "Password Recovery" : "Sign In"}
        </h1>
      </header>

      <div className="px-6 pt-4">
        <div className="mb-6 flex items-center justify-center gap-2">
          <img src={logo} alt="FindFest" className="h-10 w-10" />
          <span className="font-display text-xl font-bold text-foreground">FindFest</span>
        </div>

        {/* OAuth buttons - show on signin/signup only */}
        {(mode === "signin" || mode === "signup") && (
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

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="h-px flex-1 bg-border" />
            </div>
          </div>
        )}

        {/* Forms */}
        {mode === "signin" && (
          <SignInForm
            onForgotPassword={() => { setMode("forgot"); setError(""); }}
            onSwitchToSignup={() => { setMode("signup"); setError(""); }}
            error={error}
            setError={setError}
          />
        )}

        {mode === "signup" && (
          <SignUpForm
            onSwitchToSignin={() => { setMode("signin"); setError(""); }}
            error={error}
            setError={setError}
          />
        )}

        {mode === "forgot" && (
          <ForgotPasswordForm
            onBack={() => { setMode("signin"); setError(""); }}
            error={error}
            setError={setError}
          />
        )}

        {/* Guest */}
        {(mode === "signin" || mode === "signup") && (
          <>
            <button
              onClick={() => navigate("/")}
              className="mt-4 w-full rounded-xl border border-border py-3 text-sm font-medium text-muted-foreground"
            >
              Continue as Guest
            </button>
            <p className="mt-1 text-center text-[10px] text-muted-foreground">
              As a Guest, features will be restricted
            </p>
          </>
        )}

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
