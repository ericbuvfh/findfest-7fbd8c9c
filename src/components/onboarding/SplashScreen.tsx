import { motion } from "framer-motion";
import { useEffect, useState } from "react";

interface SplashScreenProps {
  onComplete: () => void;
}

const logoColors = ["hsl(24,95%,53%)", "hsl(30,100%,65%)", "hsl(185,60%,45%)"];

const SplashScreen = ({ onComplete }: SplashScreenProps) => {
  const [phase, setPhase] = useState<"logo" | "welcome" | "burst">("logo");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("welcome"), 3000);
    const t2 = setTimeout(() => setPhase("burst"), 6000);
    const t3 = setTimeout(() => onComplete(), 8500);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onComplete]);

  const tagline = "where no event is too small or too big";

  return (
    <div className="onboarding-dark flex min-h-screen flex-col items-center justify-center overflow-hidden">
      {/* Animated Logo Lines */}
      {phase !== "burst" && (
        <motion.div
          className="relative flex flex-col items-center"
          initial={{ x: -80, y: 60, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        >
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="my-1 h-3 rounded-full"
              style={{ background: logoColors[i] }}
              initial={{ width: 0, rotate: -15 + i * 15 }}
              animate={{
                width: [0, 50, 60, 50],
                rotate: [-15 + i * 15, -5 + i * 10, 5 + i * 5, -15 + i * 15],
                x: [0, 5 * (i - 1), -5 * (i - 1), 0],
              }}
              transition={{
                duration: 2.5,
                repeat: phase === "logo" ? Infinity : 0,
                ease: "easeInOut",
                delay: i * 0.15,
              }}
            />
          ))}
        </motion.div>
      )}

      {/* Burst animation */}
      {phase === "burst" && (
        <div className="relative h-20 w-20">
          {[0, 1, 2].map((i) =>
            Array.from({ length: 6 }).map((_, j) => (
              <motion.div
                key={`${i}-${j}`}
                className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
                style={{ background: logoColors[i] }}
                initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                animate={{
                  x: Math.cos((j * 60 + i * 20) * Math.PI / 180) * 120,
                  y: Math.sin((j * 60 + i * 20) * Math.PI / 180) * 120,
                  scale: 0,
                  opacity: 0,
                }}
                transition={{ duration: 1, ease: "easeOut", delay: i * 0.1 }}
              />
            ))
          )}
          {/* Reform lines */}
          {[0, 1, 2].map((i) => (
            <motion.div
              key={`reform-${i}`}
              className="absolute left-1/2 my-1 h-3 rounded-full"
              style={{ background: logoColors[i], top: `${30 + i * 18}%` }}
              initial={{ width: 0, x: "-50%", opacity: 0 }}
              animate={{ width: 50, opacity: 1 }}
              transition={{ duration: 0.8, delay: 1.2 + i * 0.1, ease: "easeOut" }}
            />
          ))}
        </div>
      )}

      {/* Welcome Text */}
      {(phase === "welcome" || phase === "burst") && (
        <motion.div
          className="mt-10 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="font-display text-3xl font-bold">
            Welcome to{" "}
            <span
              className="inline-block"
              style={{
                background: "linear-gradient(135deg, hsl(24,95%,53%), hsl(30,100%,65%), hsl(185,60%,45%))",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              FindFest
            </span>
          </h1>

          {/* Animated Tagline */}
          <div className="mt-4 flex flex-wrap justify-center gap-1 px-8">
            {tagline.split("").map((char, idx) => (
              <motion.span
                key={idx}
                className="font-body text-sm"
                initial={{ opacity: 0 }}
                animate={{
                  opacity: 1,
                  color: [
                    "hsl(0,0%,60%)",
                    logoColors[idx % 3],
                    "hsl(0,0%,60%)",
                  ],
                }}
                transition={{
                  opacity: { delay: 0.3 + idx * 0.03, duration: 0.2 },
                  color: { delay: 0.5 + idx * 0.03, duration: 2, repeat: Infinity },
                }}
              >
                {char === " " ? "\u00A0" : char}
              </motion.span>
            ))}
          </div>
        </motion.div>
      )}

      {/* Three dots indicator */}
      <motion.div
        className="absolute bottom-16 flex gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="h-2.5 w-2.5 rounded-full"
            style={{ background: logoColors[i] }}
            animate={{ scale: [1, 1.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
          />
        ))}
      </motion.div>
    </div>
  );
};

export default SplashScreen;
