import { BadgeCheck } from "lucide-react";

/** Shown only when the user turned on "Verified badge" in Settings. */
const VerifiedBadge = ({ className = "h-4 w-4", show = false }: { className?: string; show?: boolean }) =>
  show ? <BadgeCheck className={`${className} fill-primary text-primary-foreground`} aria-label="Verified" /> : null;

export default VerifiedBadge;
