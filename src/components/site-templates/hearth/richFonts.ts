import localFont from "next/font/local";

/**
 * The fonts an owner can pick for some words. Served from our own domain, and only fetched by a visitor's browser when words use them.
 * Each one sets a variable (--rz-f-playfair …) on the design's root; formatted words read it.
 */
const playfair = localFont({ src: "../../../app/fonts/PlayfairDisplay-latin-variable.woff2", weight: "400 900", display: "swap", preload: false, variable: "--rz-f-playfair", fallback: ["Georgia", "serif"] });
const lora = localFont({ src: "../../../app/fonts/Lora-latin-variable.woff2", weight: "400 700", display: "swap", preload: false, variable: "--rz-f-lora", fallback: ["Georgia", "serif"] });
const montserrat = localFont({ src: "../../../app/fonts/Montserrat-latin-variable.woff2", weight: "100 900", display: "swap", preload: false, variable: "--rz-f-montserrat", fallback: ["system-ui", "sans-serif"] });
const script = localFont({ src: "../../../app/fonts/DancingScript-latin-variable.woff2", weight: "400 700", display: "swap", preload: false, variable: "--rz-f-script", fallback: ["cursive"] });

export const richFontClass = [playfair, lora, montserrat, script].map((f) => f.variable).join(" ");
