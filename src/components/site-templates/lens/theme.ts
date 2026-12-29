import type { PublishedSite } from "@/lib/server/sites";

/** Lens's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared pieces work; --ln-* are its own. White or near-black, so the photographs carry the colour. */
const THEMES = {
  light: { bg: "#FFFFFF", tx: "#121615", mu: "#586360", card: "#FFFFFF", card2: "#F3F5F4", line: "rgba(18,22,21,.13)", phBg: "#E7EAE9", phDot: "rgba(18,22,21,.10)", shadow: "0 24px 60px rgba(18,22,21,.10)", band: "#0B0D0D", bandtx: "#EEF2F0" },
  dark: { bg: "#0B0D0D", tx: "#EEF2F0", mu: "#9FAAA7", card: "#141717", card2: "#141717", line: "rgba(255,255,255,.14)", phBg: "#181C1C", phDot: "rgba(255,255,255,.09)", shadow: "0 26px 70px rgba(0,0,0,.55)", band: "#000000", bandtx: "#EEF2F0" },
} as const;

export type LensMode = keyof typeof THEMES;

export const lensModeOf = (site: PublishedSite): LensMode => (site.mode === "dark" ? "dark" : "light");

/** The owner's own background and text colours belong to the look they chose, not to the other one a visitor switches to. */
export function lensVars(site: PublishedSite, mode: LensMode = lensModeOf(site)): Record<string, string> {
  const t = THEMES[mode];
  const c = mode === lensModeOf(site) ? (site.colors ?? {}) : {};
  const pick = (key: string, fallback: string) => (/^#[0-9A-Fa-f]{6}$/.test(c[key] ?? "") ? c[key] : fallback);
  const tx = pick("text", t.tx);
  const bg = pick("background", t.bg);
  return {
    "--an-bg": bg,
    "--an-tx": tx,
    "--an-mu": t.mu,
    "--an-card": t.card,
    "--an-card2": t.card2,
    "--an-line": t.line,
    "--an-ph-bg": t.phBg,
    "--an-ph-dot": t.phDot,
    "--an-shadow": t.shadow,
    "--an-act": pick("accent", tx),
    "--an-btn": pick("button", tx),
    "--an-btnt": pick("button_text", bg),
    "--ln-sage": "#24282A",
    "--ln-band": t.band,
    "--ln-bandtx": t.bandtx,
  };
}
