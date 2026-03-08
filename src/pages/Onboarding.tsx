import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import SplashScreen from "@/components/onboarding/SplashScreen";
import DiscoverSlide from "@/components/onboarding/DiscoverSlide";
import TestimonialsSlide from "@/components/onboarding/TestimonialsSlide";
import SignInSlide from "@/components/onboarding/SignInSlide";
import NameSlide from "@/components/onboarding/NameSlide";
import BirthdaySlide from "@/components/onboarding/BirthdaySlide";
import EmailUsernameSlide from "@/components/onboarding/EmailUsernameSlide";
import PhoneSlide from "@/components/onboarding/PhoneSlide";
import CategoriesSlide from "@/components/onboarding/CategoriesSlide";

type Step = "splash" | "discover" | "testimonials" | "signin" | "name" | "birthday" | "email" | "phone" | "categories" | "welcome";

const Onboarding = () => {
  const [step, setStep] = useState<Step>("splash");
  const navigate = useNavigate();

  const goHome = useCallback(() => {
    localStorage.setItem("findfest_onboarded", "true");
    navigate("/");
  }, [navigate]);

  const renderStep = () => {
    switch (step) {
      case "splash":
        return <SplashScreen onComplete={() => setStep("discover")} />;
      case "discover":
        return (
          <DiscoverSlide
            onNext={() => setStep("testimonials")}
            onBack={() => setStep("splash")}
            onSkip={goHome}
          />
        );
      case "testimonials":
        return (
          <TestimonialsSlide
            onNext={() => setStep("signin")}
            onBack={() => setStep("discover")}
            onSkip={goHome}
          />
        );
      case "signin":
        return (
          <SignInSlide
            onNext={() => setStep("name")}
            onBack={() => setStep("testimonials")}
            onSkip={goHome}
            onGuest={goHome}
          />
        );
      case "name":
        return (
          <NameSlide
            onNext={() => setStep("birthday")}
            onBack={() => setStep("signin")}
            onSkip={goHome}
          />
        );
      case "birthday":
        return (
          <BirthdaySlide
            onNext={() => setStep("email")}
            onBack={() => setStep("name")}
            onSkip={goHome}
          />
        );
      case "email":
        return (
          <EmailUsernameSlide
            onNext={() => setStep("phone")}
            onBack={() => setStep("birthday")}
            onSkip={goHome}
          />
        );
      case "phone":
        return (
          <PhoneSlide
            onNext={() => setStep("categories")}
            onBack={() => setStep("email")}
            onSkip={goHome}
          />
        );
      case "categories":
        return (
          <CategoriesSlide
            onNext={() => setStep("welcome")}
            onBack={() => setStep("phone")}
          />
        );
      case "welcome":
        return (
          <div className="onboarding-dark flex min-h-screen flex-col items-center justify-center px-8 text-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
            >
              <h1 className="font-display text-4xl font-bold" style={{ color: "hsl(0,0%,95%)" }}>
                Welcome to{" "}
                <span
                  style={{
                    background: "linear-gradient(135deg, hsl(24,95%,53%), hsl(30,100%,65%), hsl(185,60%,45%))",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  FindFest!
                </span>
              </h1>
              <p className="mt-3 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
                You're all set. Let's discover amazing events!
              </p>
              <button
                onClick={goHome}
                className="onboarding-btn-primary mt-8"
              >
                Start Exploring
              </button>
            </motion.div>
          </div>
        );
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div key={step}>
        {renderStep()}
      </motion.div>
    </AnimatePresence>
  );
};

export default Onboarding;
