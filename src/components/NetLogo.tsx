import logo from "@/assets/orbit-logo.png";

/** Nova brand mark: white orbit ring + satellite dot on a cyan-violet squircle. */
export const NetMark = ({ className = "h-7 w-7" }: { className?: string }) => (
  <img src={logo} alt="Nova" width={1024} height={1024} className={`${className} object-contain`} />
);

const NetLogo = ({ size = "text-2xl", mark = "h-7 w-7" }: { size?: string; mark?: string }) => (
  <span className="flex items-center gap-1.5">
    <NetMark className={mark} />
    <span className={`font-body font-black tracking-tight text-foreground ${size}`}>nova</span>
  </span>
);

export default NetLogo;
