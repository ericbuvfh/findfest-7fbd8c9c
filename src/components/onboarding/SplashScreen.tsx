import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState, useCallback } from "react";

interface SplashScreenProps {
  onComplete: () => void;
}

const logoColors = ["hsl(24,95%,53%)", "hsl(30,100%,65%)", "hsl(185,60%,45%)"];
const tagline = "where no event is too small or too big";

const SplashScreen = ({ onComplete }: SplashScreenProps) => {
  const [phase, setPhase] = useState<"lines-move" | "welcome" | "circle" | "burst" | "reform">("lines-move");

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase("welcome"), 5000),
      setTimeout(() => setPhase("circle"), 7000),
      setTimeout(() => setPhase("burst"), 8000),
      setTimeout(() => setPhase("reform"), 9000),
      setTimeout(() => onComplete(), 10000),
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <div className="onboarding-dark flex min-h-screen flex-col items-center justify-center overflow-hidden relative">
      {/* Three-line logo: starts bottom-left, glides to center */}
      <AnimatePresence mode="wait">
        {(phase === "lines-move" || phase === "welcome") && (
          <motion.div
            key="logo-lines"
            className="flex flex-col items-center gap-1.5"
            initial={{ x: -120, y: 140, opacity: 0, scale: 0.7 }}
            animate={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 1.8, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="rounded-full"
                style={{ background: logoColors[i], height: 6 }}
                initial={{ width: 0 }}
                animate={{
                  width: [0, 48 + i * 8, 56 + i * 4, 48 + i * 8],
                  rotate: [-12 + i * 12, -4 + i * 6, 4 + i * 3, -12 + i * 12],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.15,
                }}
              />
            ))}
          </motion.div>
        )}

        {/* Circle morph phase */}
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
                background: `conic-gradient(${logoColors[0]}, ${logoColors[1]}, ${logoColors[2]}, ${logoColors[0]})`,
              }}
              initial={{ width: 20, height: 20, opacity: 0 }}
              animate={{ width: 80, height: 80, opacity: 1, rotate: 360 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          </motion.div>
        )}

        {/* Burst particles */}
        {phase === "burst" && (
          <motion.div key="burst" className="relative h-24 w-24">
            {[0, 1, 2].map((i) =>
              Array.from({ length: 8 }).map((_, j) => (
                <motion.div
                  key={`p-${i}-${j}`}
                  className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
                  style={{ background: logoColors[i] }}
                  initial={{ x: 0, y: 0, scale: 1.5, opacity: 1 }}
                  animate={{
                    x: Math.cos(((j * 45) + (i * 15)) * Math.PI / 180) * 140,
                    y: Math.sin(((j * 45) + (i * 15)) * Math.PI / 180) * 140,
                    scale: 0,
                    opacity: 0,
                  }}
                  transition={{ duration: 0.8, ease: "easeOut", delay: i * 0.05 }}
                />
              ))
            )}
          </motion.div>
        )}

        {/* Reform lines */}
        {phase === "reform" && (
          <motion.div
            key="reform"
            className="flex flex-col items-center gap-1.5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          >
            {[0, 1, 2].map((i) => (
              <motion.div
                key={`r-${i}`}
                className="rounded-full"
                style={{ background: logoColors[i], height: 6 }}
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 48 + i * 8, opacity: 1 }}
                transition={{ duration: 0.5, delay: i * 0.1, ease: "easeOut" }}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Welcome text — fades in at 5s */}
      <AnimatePresence>
        {(phase === "welcome" || phase === "circle" || phase === "burst" || phase === "reform") && (
          <motion.div
            className="mt-10 text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <h1 className="font-display text-3xl font-bold text-foreground">
              Welcome to{" "}
              <span className="text-gradient-warm inline-block">FindFest</span>
            </h1>

            {/* Animated tagline — per-letter color cycle + soft underline */}
            <div className="mt-4 flex flex-wrap justify-center gap-0.5 px-8 relative">
              {tagline.split("").map((char, idx) => (
                <motion.span
                  key={idx}
                  className="font-body text-sm"
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: 1,
                    color: [
                      "hsl(0,0%,55%)",
                      logoColors[idx % 3],
                      "hsl(0,0%,55%)",
                    ],
                  }}
                  transition={{
                    opacity: { delay: idx * 0.025, duration: 0.15 },
                    color: { delay: 0.3 + idx * 0.025, duration: 2.5, repeat: Infinity, ease: "easeInOut" },
                  }}
                >
                  {char === " " ? "\u00A0" : char}
                </motion.span>
              ))}
              {/* Moving underline */}
              <motion.div
                className="absolute -bottom-1 h-[2px] rounded-full"
                style={{ background: "hsl(var(--primary))" }}
                initial={{ width: 0, left: "10%" }}
                animate={{ width: ["0%", "40%", "0%"], left: ["10%", "50%", "90%"] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom dots indicator */}
      <motion.div
        className="absolute bottom-16 flex gap-2.5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5 }}
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="h-2 w-2 rounded-full"
            style={{ background: logoColors[i] }}
            animate={{ scale: [1, 1.4, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
          />
        ))}
      </motion.div>
    </div>
  );
};

export default SplashScreen;
