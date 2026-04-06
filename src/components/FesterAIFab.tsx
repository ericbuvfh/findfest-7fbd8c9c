import { Sparkles } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

const FesterAIFab = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const hiddenPaths = ["/auth", "/fester-ai", "/live"];
  if (hiddenPaths.some((p) => location.pathname.startsWith(p))) return null;

  return (
    <button
      onClick={() => navigate("/fester-ai")}
      className="fixed right-4 top-20 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-primary shadow-lg shadow-primary/30 transition-transform active:scale-90 hover:scale-105"
      aria-label="Fester AI"
    >
      <Sparkles className="h-5 w-5 text-primary-foreground" />
    </button>
  );
};

export default FesterAIFab;
