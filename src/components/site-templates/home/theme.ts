import type { PublishedSite } from "@/lib/server/sites";

/** Home's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work; --hm-* are Home's own. */
const THEMES = {
  dark: { bg: "#0F1A14", tx: "#EEF3EC", mu: "#A3B5A8", card: "#17261D", card2: "#1F3327", line: "rgba(255,255,255,.14)", phBg: "#1B2C21", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.5)", act: "#8FD4A4", btn: "#E9B949", btnt: "#13241A", ink: "#1F3327", inkTx: "#EEF3EC" },
  light: { bg: "#FAFAF5", tx: "#14281D", mu: "#5D6E62", card: "#FFFFFF", card2: "#EEF2E4", line: "rgba(20,40,29,.13)", phBg: "#E6EBDB", phDot: "rgba(20,40,29,.11)", shadow: "0 22px 50px rgba(20,40,29,.14)", act: "#1F5A3A", btn: "#E9B949", btnt: "#13241A", ink: "#1B3A29", inkTx: "#F1F5EC" },
} as const;

export function homeVars(site: PublishedSite): Record<string, string> {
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
    "--hm-ink": t.ink,
    "--hm-ink-tx": t.inkTx,
  };
}
