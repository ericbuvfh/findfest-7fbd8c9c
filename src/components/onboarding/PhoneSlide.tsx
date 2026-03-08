import { useState } from "react";
import { motion } from "framer-motion";
import OnboardingLayout from "./OnboardingLayout";

interface Props {
  onNext: (phone: string) => void;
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
      onNext={() => onNext(phone ? `${countryCode}${phone}` : "")}
      onBack={onBack}
      onSkip={onSkip}
      nextLabel="Next"
    >
      <motion.h1
        className="font-display text-4xl font-bold"
        style={{ color: "hsl(0,0%,95%)" }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        Phone Number
      </motion.h1>
      <p className="mt-2 text-sm" style={{ color: "hsl(0,0%,50%)" }}>
        This is only used if we need to contact you. It will never be shown publicly.
      </p>

      <div className="mt-8 space-y-4">
        <div>
          <label className="mb-1 block text-xs" style={{ color: "hsl(0,0%,50%)" }}>
            Country Code
          </label>
          <select
            className="onboarding-input"
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
          >
            {countryCodes.map((c) => (
              <option key={c.code} value={c.code} style={{ background: "hsl(220,25%,8%)" }}>
                {c.country} ({c.code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs" style={{ color: "hsl(0,0%,50%)" }}>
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

      <p className="mt-4 text-[10px]" style={{ color: "hsl(0,0%,35%)" }}>
        This step is optional — you can skip it if you prefer.
      </p>
    </OnboardingLayout>
  );
};

export default PhoneSlide;
