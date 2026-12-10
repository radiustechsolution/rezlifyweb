import type { PublishedSite } from "@/lib/server/sites";

/** Fashion's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work; --fa-* are Fashion's own. */
const THEMES = {
  dark: { bg: "#141210", tx: "#F4F0EB", mu: "#A9A29A", card: "#1E1B18", card2: "#2A2622", line: "rgba(255,255,255,.14)", phBg: "#25211D", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.5)", act: "#D3B49C", btn: "#F4F0EB", btnt: "#141210", ink: "#2A2622", inkTx: "#F4F0EB" },
  light: { bg: "#F7F5F2", tx: "#1C1917", mu: "#6F6A64", card: "#FFFFFF", card2: "#EDE8E2", line: "rgba(28,25,23,.13)", phBg: "#E7E1DA", phDot: "rgba(28,25,23,.10)", shadow: "0 22px 50px rgba(28,25,23,.13)", act: "#7A5C48", btn: "#1C1917", btnt: "#FFFFFF", ink: "#1C1917", inkTx: "#F4F0EB" },
} as const;

export function fashionVars(site: PublishedSite): Record<string, string> {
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
    "--fa-ink": t.ink,
    "--fa-ink-tx": t.inkTx,
    "--hm-ink": t.ink,
    "--hm-ink-tx": t.inkTx,
  };
}
