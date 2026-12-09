import type { PublishedSite } from "@/lib/server/sites";

/** Lens's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared pieces work; --ln-* are its glow and glass colours. */
const THEMES = {
  dark: { bg: "#05070D", tx: "#EEF3FF", mu: "#A9B3C8", card: "#0D1220", card2: "#161C2F", line: "rgba(255,255,255,.12)", phBg: "#0F1527", phDot: "rgba(255,255,255,.1)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#6EE7FF", btn: "#6EE7FF", btnt: "#05070D", g1: "#6EE7FF", g2: "#9B7BFF", g3: "#7CFFCB", blob1: "#1E6BFF", blob2: "#8B5CFF", blobOp: ".42", glass: "linear-gradient(160deg, rgba(255,255,255,.09), rgba(255,255,255,.03))", glassShadow: "inset 0 1px 0 rgba(255,255,255,.14), 0 24px 60px rgba(0,0,0,.28)" },
  light: { bg: "#F4F6FC", tx: "#0B1020", mu: "#52607C", card: "#FFFFFF", card2: "#EEF1FA", line: "rgba(11,16,32,.12)", phBg: "#E6EAF5", phDot: "rgba(11,16,32,.14)", shadow: "0 24px 60px rgba(30,50,120,.12)", act: "#1E6BFF", btn: "#1E6BFF", btnt: "#FFFFFF", g1: "#1E6BFF", g2: "#7C4DFF", g3: "#0E9F8B", blob1: "#8FB6FF", blob2: "#C3A6FF", blobOp: ".5", glass: "linear-gradient(160deg, rgba(255,255,255,.95), rgba(255,255,255,.7))", glassShadow: "0 1px 0 #fff inset, 0 20px 50px rgba(30,50,120,.1)" },
} as const;

export function lensVars(site: PublishedSite): Record<string, string> {
  const t = THEMES[site.mode] ?? THEMES.dark;
  const c = site.colors ?? {};
  const hex = (v?: string) => (v && /^#[0-9A-Fa-f]{6}$/.test(v) ? v : null);
  const pick = (key: string, fallback: string) => hex(c[key]) ?? fallback;
  const button = hex(c.button);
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
    "--an-act": pick("accent", t.act),
    "--an-btn": button ?? t.btn,
    "--an-btnt": pick("button_text", t.btnt),
    "--ln-g1": button ?? pick("accent", t.g1),
    "--ln-g2": button ?? t.g2,
    "--ln-g3": t.g3,
    "--ln-blob1": t.blob1,
    "--ln-blob2": t.blob2,
    "--ln-blob-op": t.blobOp,
    "--ln-glass": t.glass,
    "--ln-glass-shadow": t.glassShadow,
  };
}
