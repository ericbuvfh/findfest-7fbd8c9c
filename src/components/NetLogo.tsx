import logo from "@/assets/findfest-logo.png";

/** FindFest brand mark: white star badge on a red squircle. */
export const NetMark = ({ className = "h-7 w-7" }: { className?: string }) => (
  <img src={logo} alt="FindFest" width={512} height={512} className={`${className} object-contain`} />
);

const NetLogo = ({ size = "text-2xl", mark = "h-7 w-7" }: { size?: string; mark?: string }) => (
  <span className="flex items-center gap-1.5">
    <NetMark className={mark} />
    <span className={`font-body font-black tracking-tight text-primary ${size}`}>findfest</span>
  </span>
);

export default NetLogo;
