import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

interface SplashScreenProps {
  onComplete: () => void;
}

const logoColors = [
  "hsl(var(--primary))",
  "hsl(var(--orange-light))",
  "hsl(var(--teal-light))",
];

const tagline = "where no event is too small or too big";

const SplashScreen = ({ onComplete }: SplashScreenProps) => {
  const [phase, setPhase] = useState<"lines-move" | "welcome" | "circle" | "burst" | "reform">("lines-move");

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase("welcome"), 4000),
      setTimeout(() => setPhase("circle"), 6500),
      setTimeout(() => setPhase("burst"), 7500),
      setTimeout(() => setPhase("reform"), 8500),
      setTimeout(() => onComplete(), 9500),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <div className="onboarding-dark flex min-h-screen flex-col items-center justify-center overflow-hidden relative px-8">
      {/* Three-line logo */}
      <AnimatePresence mode="wait">
        {(phase === "lines-move" || phase === "welcome") && (
          <motion.div
            key="logo-lines"
            className="flex flex-col items-center gap-2"
            initial={{ x: -100, y: 120, opacity: 0, scale: 0.6 }}
            animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 2, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="rounded-full"
                style={{ background: logoColors[i], height: 5 }}
                initial={{ width: 0 }}
                animate={{
                  width: [0, 40 + i * 10, 50 + i * 6, 40 + i * 10],
                }}
                transition={{
                  duration: 3.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.2,
                }}
              />
            ))}
          </motion.div>
        )}

        {phase === "circle" && (
          <motion.div
            key="circle"
            className="flex items-center justify-center"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="rounded-full"
              style={{
                background: `conic-gradient(hsl(var(--primary)), hsl(var(--orange-light)), hsl(var(--teal-light)), hsl(var(--primary)))`,
              }}
              initial={{ width: 16, height: 16, opacity: 0 }}
              animate={{ width: 72, height: 72, opacity: 1, rotate: 360 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          </motion.div>
        )}

        {phase === "burst" && (
          <motion.div key="burst" className="relative h-20 w-20">
            {[0, 1, 2].map((i) =>
              Array.from({ length: 8 }).map((_, j) => (
                <motion.div
                  key={`p-${i}-${j}`}
                  className="absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full"
                  style={{ background: logoColors[i] }}
                  initial={{ x: 0, y: 0, scale: 1.5, opacity: 1 }}
                  animate={{
                    x: Math.cos(((j * 45) + (i * 15)) * Math.PI / 180) * 120,
                    y: Math.sin(((j * 45) + (i * 15)) * Math.PI / 180) * 120,
                    scale: 0,
                    opacity: 0,
                  }}
                  transition={{ duration: 0.7, ease: "easeOut", delay: i * 0.04 }}
                />
              ))
            )}
          </motion.div>
        )}

        {phase === "reform" && (
          <motion.div
            key="reform"
            className="flex flex-col items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            {[0, 1, 2].map((i) => (
              <motion.div
                key={`r-${i}`}
                className="rounded-full"
                style={{ background: logoColors[i], height: 5 }}
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 40 + i * 10, opacity: 1 }}
                transition={{ duration: 0.4, delay: i * 0.1, ease: "easeOut" }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Welcome text */}
      <AnimatePresence>
        {(phase === "welcome" || phase === "circle" || phase === "burst" || phase === "reform") && (
          <motion.div
            className="mt-12 text-center"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="font-display text-[28px] font-bold tracking-tight text-foreground leading-tight">
              Welcome to{" "}
              <span className="text-gradient-warm inline-block">FindFest</span>
            </h1>

            {/* Animated tagline */}
            <div className="mt-5 flex flex-wrap justify-center gap-[1px] px-4 relative">
              {tagline.split("").map((char, idx) => (
                <motion.span
                  key={idx}
                  className="font-body text-[13px] tracking-wide"
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: 1,
                    color: [
                      "hsl(220 10% 55%)",
                      logoColors[idx % 3],
                      "hsl(220 10% 55%)",
                    ],
                  }}
                  transition={{
                    opacity: { delay: idx * 0.02, duration: 0.12 },
                    color: { delay: 0.3 + idx * 0.02, duration: 2.8, repeat: Infinity, ease: "easeInOut" },
                  }}
                >
                  {char === " " ? "\u00A0" : char}
                </motion.span>
              ))}
              <motion.div
                className="absolute -bottom-2 h-[1.5px] rounded-full bg-primary"
                initial={{ width: 0, left: "10%" }}
                animate={{ width: ["0%", "35%", "0%"], left: ["10%", "50%", "90%"] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom dots */}
      <motion.div
        className="absolute bottom-14 flex gap-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: logoColors[i] }}
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
          />
        ))}
      </motion.div>
    </div>
  );
};

export default SplashScreen;
