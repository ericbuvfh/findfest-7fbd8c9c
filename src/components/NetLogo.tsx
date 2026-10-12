/** Nèt brand mark: a globe woven like a net, plus the wordmark. */
export const NetMark = ({ className = "h-7 w-7" }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden fill="none">
    <rect x="1" y="1" width="62" height="62" rx="16" className="fill-foreground" />
    <g className="stroke-background" strokeWidth="2.4" strokeLinecap="round">
      <circle cx="32" cy="32" r="19" />
      <ellipse cx="32" cy="32" rx="8" ry="19" />
      <path d="M13 32h38M16 22h32M16 42h32" />
    </g>
    <circle cx="45" cy="17" r="4" className="fill-primary" />
  </svg>
);

const NetLogo = ({ size = "text-2xl", mark = "h-7 w-7" }: { size?: string; mark?: string }) => (
  <span className="flex items-center gap-2">
    <NetMark className={mark} />
    <span className={`font-body font-extrabold tracking-tight text-foreground ${size}`}>
      n<span className="relative">è</span>t
    </span>
  </span>
);

export default NetLogo;
