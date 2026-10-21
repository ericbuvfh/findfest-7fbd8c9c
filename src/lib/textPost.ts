/** Background choices for short text-only posts (Facebook style). */
export const TEXT_BGS: { id: string; css: string }[] = [
  { id: "blue", css: "linear-gradient(135deg,#1877F2,#0A4FB5)" },
  { id: "sunset", css: "linear-gradient(135deg,#FF7A59,#E1306C)" },
  { id: "purple", css: "linear-gradient(135deg,#8E2DE2,#4A00E0)" },
  { id: "green", css: "linear-gradient(135deg,#11998E,#38EF7D)" },
  { id: "red", css: "linear-gradient(135deg,#F12711,#F5AF19)" },
  { id: "dark", css: "linear-gradient(135deg,#232526,#414345)" },
];
export const TEXT_POST_MAX = 200;
export const bgCss = (id?: string | null) => TEXT_BGS.find((b) => b.id === id)?.css ?? null;
