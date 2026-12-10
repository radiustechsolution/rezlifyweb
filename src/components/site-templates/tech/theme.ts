import type { PublishedSite } from "@/lib/server/sites";

/** Tech's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work; --tc-* are Tech's own. */
const THEMES = {
  dark: { bg: "#0A1224", tx: "#EAF0FF", mu: "#97A6C4", card: "#111C36", card2: "#16264A", line: "rgba(255,255,255,.14)", phBg: "#14213F", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.5)", act: "#6EA3FF", btn: "#3B82F6", btnt: "#FFFFFF", ink: "#16264A", inkTx: "#EAF0FF" },
  light: { bg: "#F6F8FC", tx: "#0B1730", mu: "#5A6B88", card: "#FFFFFF", card2: "#E8EFFD", line: "rgba(11,23,48,.12)", phBg: "#E3E9F5", phDot: "rgba(11,23,48,.10)", shadow: "0 22px 50px rgba(11,23,48,.14)", act: "#1D5FD8", btn: "#1D5FD8", btnt: "#FFFFFF", ink: "#0B1B3C", inkTx: "#F1F5FF" },
} as const;

export function techVars(site: PublishedSite): Record<string, string> {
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
    "--tc-ink": t.ink,
    "--tc-ink-tx": t.inkTx,
    "--hm-ink": t.ink,
    "--hm-ink-tx": t.inkTx,
  };
}
