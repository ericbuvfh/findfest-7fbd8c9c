import { Sparkles } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

const HIDDEN_ROUTES = ["/auth", "/fester-ai", "/post"];

const FesterAIFab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  if (HIDDEN_ROUTES.some((r) => location.pathname.startsWith(r))) return null;

  return (
    <motion.button
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileTap={{ scale: 0.92 }}
      onClick={() => navigate("/fester-ai")}
      aria-label="Open Fester AI chatbot"
      className="fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-primary to-blue-500 text-primary-foreground shadow-lg shadow-primary/30 ring-2 ring-background"
    >
      <Sparkles className="h-5 w-5" />
      <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-background" />
    </motion.button>
  );
};

export default FesterAIFab;
