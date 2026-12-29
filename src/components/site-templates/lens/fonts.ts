import localFont from "next/font/local";

/** The lettering a photographer can choose for the whole website. Only the chosen one is downloaded by visitors. */
const jakarta = localFont({ src: "../../../app/fonts/PlusJakartaSans-latin-variable.woff2", weight: "200 800", variable: "--font-ln-jakarta", display: "swap", preload: false });
const playfair = localFont({ src: "../../../app/fonts/PlayfairDisplay-latin-variable.woff2", weight: "400 900", variable: "--font-ln-playfair", display: "swap", preload: false });
const cormorant = localFont({ src: "../../../app/fonts/CormorantGaramond-latin-variable.woff2", weight: "300 700", variable: "--font-ln-cormorant", display: "swap", preload: false });
const grotesk = localFont({ src: "../../../app/fonts/SpaceGrotesk-latin-variable.woff2", weight: "300 700", variable: "--font-ln-grotesk", display: "swap", preload: false });

const FONTS = { jakarta, playfair, cormorant, grotesk } as const;

/** The class that loads the chosen font, and the name the style sheet reads it by. */
export function lensFont(choice: unknown): { className: string; style: Record<string, string> } {
  const key = typeof choice === "string" && choice in FONTS ? (choice as keyof typeof FONTS) : "jakarta";
  return { className: FONTS[key].variable, style: { "--ln-font": `var(--font-ln-${key})` } };
}
