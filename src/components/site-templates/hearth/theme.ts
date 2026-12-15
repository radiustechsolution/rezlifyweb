import { isFolio } from "@/lib/folio";
import type { PublishedSite } from "@/lib/server/sites";

/** Hearth's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared pieces work. */
const THEMES = {
  dark: {
    bg: "#141416", tx: "#ECEEF2", mu: "#B9BEC8", ink2: "#C5C9D2", card: "rgba(255,255,255,.05)", card2: "#1C1C1F", line: "rgba(255,255,255,.10)", btnline: "rgba(255,255,255,.28)",
    hover: "rgba(255,255,255,.08)", phBg: "#2A2C33", phDot: "rgba(255,255,255,.07)", shadow: "0 24px 60px rgba(0,0,0,.45)", accent: "#8FB3E0", onAcc: "#141416", glow: ".22", glow2: ".26", speck: ".9", grain: ".1",
  },
  light: {
    bg: "#F7F6F3", tx: "#17181C", mu: "#5B606B", ink2: "#3B3F48", card: "#FFFFFF", card2: "#EFEDE8", line: "rgba(20,20,22,.10)", btnline: "rgba(20,20,22,.30)",
    hover: "rgba(20,20,22,.06)", phBg: "#E4E2DC", phDot: "rgba(20,20,22,.08)", shadow: "0 24px 60px rgba(20,20,22,.14)", accent: "#8FB3E0", onAcc: "#FFFFFF", glow: ".16", glow2: ".18", speck: ".55", grain: ".08",
  },
} as const;

/** Cornerstone: white or near-black, hairlines, a cool slate accent. Same keys as Hearth's, so every shared piece works. */
const CS = {
  dark: {
    bg: "#151516", tx: "#ECECEA", mu: "#A0A09C", ink2: "#CFCFCB", card: "#1F1F21", card2: "#1B1B1D", line: "rgba(255,255,255,.12)", btnline: "rgba(255,255,255,.3)",
    hover: "rgba(255,255,255,.07)", phBg: "#2A2A2D", phDot: "rgba(255,255,255,.06)", shadow: "none", accent: "#9BB8DD", onAcc: "#101012", glow: "0", glow2: "0", speck: "0", grain: ".05",
  },
  light: {
    bg: "#FFFFFF", tx: "#232322", mu: "#6A6A67", ink2: "#3A3A38", card: "#FFFFFF", card2: "#F2F2F0", line: "rgba(35,35,34,.14)", btnline: "rgba(35,35,34,.4)",
    hover: "rgba(35,35,34,.06)", phBg: "#E6E6E3", phDot: "rgba(35,35,34,.07)", shadow: "none", accent: "#3D5A80", onAcc: "#FFFFFF", glow: "0", glow2: "0", speck: "0", grain: ".04",
  },
} as const;

/** Lumen: white or near-black, soft shadows, a cool slate-teal accent. Same keys as Hearth's, so every shared piece works. */
const LU = {
  dark: {
    bg: "#0F1113", tx: "#F0F1F3", mu: "#9BA0A8", ink2: "#CDD0D5", card: "#171A1E", card2: "#14171A", line: "rgba(255,255,255,.10)", btnline: "rgba(255,255,255,.3)",
    hover: "rgba(255,255,255,.07)", phBg: "#22262B", phDot: "rgba(255,255,255,.05)", shadow: "0 8px 28px rgba(0,0,0,.35)", accent: "#7FB8D4", onAcc: "#0F1113", glow: "0", glow2: "0", speck: "0", grain: ".03",
  },
  light: {
    bg: "#FFFFFF", tx: "#14161A", mu: "#5E636C", ink2: "#2E3238", card: "#FFFFFF", card2: "#F5F6F8", line: "rgba(20,22,26,.10)", btnline: "rgba(20,22,26,.35)",
    hover: "rgba(20,22,26,.05)", phBg: "#E4E7EB", phDot: "rgba(20,22,26,.06)", shadow: "0 8px 28px rgba(20,22,26,.07)", accent: "#2F6F8F", onAcc: "#FFFFFF", glow: "0", glow2: "0", speck: "0", grain: ".03",
  },
} as const;

/** Beacon: near-white or deep navy, square corners, an indigo accent. Same keys as Hearth's, so every shared piece works. */
const BC = {
  dark: {
    bg: "#0D0C1D", tx: "#EEEEF6", mu: "#9C9DB2", ink2: "#CFCFE0", card: "#15152B", card2: "#12112A", line: "rgba(255,255,255,.12)", btnline: "rgba(255,255,255,.3)",
    hover: "rgba(255,255,255,.07)", phBg: "#22223A", phDot: "rgba(255,255,255,.05)", shadow: "none", accent: "#6B77FF", onAcc: "#FFFFFF", glow: "0", glow2: "0", speck: "0", grain: ".02",
  },
  light: {
    bg: "#F7F7FA", tx: "#0D0C1D", mu: "#5F6070", ink2: "#2A2A3A", card: "#FFFFFF", card2: "#EEEEF4", line: "rgba(13,12,29,.12)", btnline: "rgba(13,12,29,.35)",
    hover: "rgba(13,12,29,.05)", phBg: "#DCDCE6", phDot: "rgba(13,12,29,.06)", shadow: "none", accent: "#4B57F0", onAcc: "#FFFFFF", glow: "0", glow2: "0", speck: "0", grain: ".02",
  },
} as const;

/** Folio: warm paper or near-black, soft hairlines, the green of the brand, and a gentle film grain. Same keys as Hearth's, so every shared piece works. */
const FO = {
  dark: {
    bg: "#121311", tx: "#ECEBE6", mu: "#A9AAA2", ink2: "#CFCFC8", card: "#1B1C1A", card2: "#171816", line: "rgba(255,255,255,.11)", btnline: "rgba(255,255,255,.3)",
    hover: "rgba(255,255,255,.07)", phBg: "#2A2B28", phDot: "rgba(255,255,255,.06)", shadow: "0 24px 60px rgba(0,0,0,.4)", accent: "#2F9E6A", onAcc: "#0E1410", glow: "0", glow2: "0", speck: "0", grain: ".07",
  },
  light: {
    bg: "#FAF8F4", tx: "#1B1A17", mu: "#6A675F", ink2: "#3D3B35", card: "#FFFFFF", card2: "#F1EEE7", line: "rgba(27,26,23,.12)", btnline: "rgba(27,26,23,.35)",
    hover: "rgba(27,26,23,.05)", phBg: "#E8E4DB", phDot: "rgba(27,26,23,.07)", shadow: "0 24px 60px rgba(27,26,23,.12)", accent: "#054F31", onAcc: "#FFFFFF", glow: "0", glow2: "0", speck: "0", grain: ".06",
  },
} as const;

/** Vellum: Folio on warmer paper, and a warm near-black at night. */
const VE = {
  dark: { ...FO.dark, bg: "#16130F", card: "#1F1B16", card2: "#1A1713", phBg: "#2C2720", mu: "#ADA699", line: "rgba(255,245,230,.12)", hover: "rgba(255,245,230,.07)" },
  light: { ...FO.light, bg: "#F4EEE2", card: "#FBF8F1", card2: "#EBE3D3", phBg: "#E0D6C2", mu: "#6E675A", line: "rgba(40,30,15,.14)", hover: "rgba(40,30,15,.05)" },
} as const;

const HEX = /^#[0-9A-Fa-f]{6}$/;
const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const hex = (c: number[]) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
const luminance = (h: string) => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const dim = (h: string, k: number) => hex(rgb(h).map((v) => v * k));

/** The same colour turned round the wheel, for the second glow and the second accent word. */
function shifted(h: string, degrees: number): string {
  const [r, g, b] = rgb(h).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  let hue = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue *= 60;
  }
  hue = (hue + degrees + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((hue / 60) % 2) - 1)), m = l - c / 2;
  const [r1, g1, b1] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
  return hex([(r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255]);
}

export function hearthVars(site: PublishedSite): Record<string, string> {
  const mode = site.mode === "light" ? "light" : "dark";
  const cs = site.templateKey === "cornerstone";
  const lu = site.templateKey === "lumen";
  const bc = site.templateKey === "beacon";
  const fo = isFolio(site.templateKey);
  const t = (cs ? CS : lu ? LU : bc ? BC : fo ? (site.templateKey === "vellum" ? VE : FO) : THEMES)[mode];
  const c = site.colors ?? {};
  const pick = (key: string, fallback: string) => (HEX.test(c[key] ?? "") ? c[key] : fallback);
  // Folio's deep green would vanish on its dark page, so a very dark accent is lifted there.
  const chosen = fo && mode === "dark" && luminance(pick("accent", t.accent)) < 0.3 ? t.accent : pick("accent", t.accent);
  // A pale accent would be hard to read on a light page, so it is darkened there.
  const act = mode === "light" && luminance(chosen) > 0.45 ? dim(chosen, 0.5) : chosen;
  const act2 = shifted(act, cs ? 15 : lu ? 8 : bc ? 10 : fo ? 12 : mode === "light" ? 35 : 50);
  const btn = pick("button", cs ? (mode === "light" ? "#232322" : "#ECECEA") : act);
  return {
    "--an-bg": pick("background", t.bg),
    "--an-tx": pick("text", t.tx),
    "--an-mu": t.mu,
    "--an-card": t.card,
    "--an-card2": t.card2,
    "--an-line": t.line,
    "--an-ph-bg": t.phBg,
    "--an-ph-dot": t.phDot,
    "--an-shadow": t.shadow,
    "--an-act": act,
    "--an-btn": btn,
    "--an-btnt": pick("button_text", luminance(btn) > 0.55 ? "#141416" : "#FFFFFF"),
    "--hr-acc": act,
    "--hr-acc2": act2,
    "--hr-onacc": luminance(act) > 0.55 ? "#141416" : "#FFFFFF",
    "--hr-ink2": t.ink2,
    "--hr-btnline": t.btnline,
    "--hr-hover": t.hover,
    "--hr-glow": t.glow,
    "--hr-glow2": t.glow2,
    "--hr-speck": t.speck,
    "--hr-grain": String(Number(t.grain) * (site.grain === "off" ? 0 : site.grain === "film" ? 2 : 1)),
  };
}
