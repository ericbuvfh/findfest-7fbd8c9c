import logo from "@/assets/blaze-logo.png";

/** Blaze brand mark: three-colour flame (orange, red, blue) with a black core. */
export const NetMark = ({ className = "h-7 w-7" }: { className?: string }) => (
  <img src={logo} alt="Blaze" width={1024} height={1024} className={`${className} object-contain`} />
);

const NetLogo = ({ size = "text-2xl", mark = "h-7 w-7" }: { size?: string; mark?: string }) => (
  <span className="flex items-center gap-1">
    <NetMark className={mark} />
    <span className={`font-body font-black tracking-tight text-foreground ${size}`}>blaze</span>
  </span>
);

export default NetLogo;
