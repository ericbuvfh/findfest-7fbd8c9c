import logo from "@/assets/findfest-logo.png";

/** FindFest brand mark: blue & white compass pin. */
export const NetMark = ({ className = "h-7 w-7" }: { className?: string }) => (
  <img src={logo} alt="FindFest" className={`${className} rounded-lg object-cover`} />
);

const NetLogo = ({ size = "text-2xl", mark = "h-7 w-7" }: { size?: string; mark?: string }) => (
  <span className="flex items-center gap-1.5">
    <NetMark className={mark} />
    <span className={`font-body font-extrabold tracking-tight text-primary ${size}`}>findfest</span>
  </span>
);

export default NetLogo;
