import { useState } from "react";
import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";

interface Props {
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

const countryCodes = [
  { code: "+254", country: "🇰🇪 Kenya" },
  { code: "+1", country: "🇺🇸 USA" },
  { code: "+44", country: "🇬🇧 UK" },
  { code: "+234", country: "🇳🇬 Nigeria" },
  { code: "+255", country: "🇹🇿 Tanzania" },
  { code: "+256", country: "🇺🇬 Uganda" },
  { code: "+27", country: "🇿🇦 South Africa" },
  { code: "+91", country: "🇮🇳 India" },
];

const PhoneSlide = ({ onNext, onBack, onSkip }: Props) => {
  const [countryCode, setCountryCode] = useState("+254");
  const [phone, setPhone] = useState("");

  return (
    <OnboardingLayout
      step={6}
      totalSteps={8}
      onNext={onNext}
      onBack={onBack}
      onSkip={onSkip}
      nextLabel="Next"
    >
      <motion.h1
        className="font-display text-[32px] font-bold tracking-tight text-foreground"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        Phone Number
      </motion.h1>
      <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">
        This is only used if we need to contact you. It will never be shown publicly.
      </p>

      <div className="mt-10 space-y-5">
        <div>
          <label className="mb-1.5 block text-[11px] font-medium tracking-wide text-muted-foreground">
            Country Code
          </label>
          <select
            className="onboarding-input"
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
          >
            {countryCodes.map((c) => (
              <option key={c.code} value={c.code} className="bg-background text-foreground">
                {c.country} ({c.code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-medium tracking-wide text-muted-foreground">
            Phone Number
          </label>
          <input
            type="tel"
            className="onboarding-input"
            placeholder="712345678"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
          />
        </div>
      </div>

      <p className="mt-5 text-[10px] tracking-wide text-muted-foreground/50">
        This step is optional — you can skip it if you prefer.
      </p>
    </OnboardingLayout>
  );
};

export default PhoneSlide;
