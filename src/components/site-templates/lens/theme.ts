import type { PublishedSite } from "@/lib/server/sites";

/** Lens's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so the shared pieces work; --ln-* are its own. Light is warm paper with a sage accent; dark is near-black. */
const THEMES = {
  light: { bg: "#F3F3EF", tx: "#111311", mu: "#686D66", card: "#FFFFFF", card2: "#E8EAE3", line: "rgba(17,19,17,.12)", phBg: "#DADDD3", phDot: "rgba(17,19,17,.12)", shadow: "0 24px 60px rgba(30,40,30,.12)", act: "#5B6F60", btn: "#111311", btnt: "#FFFFFF", sage: "#9AA99D", band: "#0B0C0B", bandtx: "#F1F2EE" },
  dark: { bg: "#0B0C0B", tx: "#F1F2EE", mu: "#9EA39B", card: "#151715", card2: "#1E211E", line: "rgba(241,242,238,.13)", phBg: "#171A17", phDot: "rgba(255,255,255,.09)", shadow: "0 26px 70px rgba(0,0,0,.55)", act: "#B9C8BC", btn: "#F1F2EE", btnt: "#0B0C0B", sage: "#6F7F73", band: "#000000", bandtx: "#F1F2EE" },
} as const;

export function lensVars(site: PublishedSite): Record<string, string> {
  const t = THEMES[site.mode] ?? THEMES.light;
  const c = site.colors ?? {};
  const pick = (key: string, fallback: string) => (/^#[0-9A-Fa-f]{6}$/.test(c[key] ?? "") ? c[key] : fallback);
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
    "--an-btn": pick("button", t.btn),
    "--an-btnt": pick("button_text", t.btnt),
    "--ln-sage": t.sage,
    "--ln-band": t.band,
    "--ln-bandtx": t.bandtx,
  };
}
