import type { PublishedSite } from "@/lib/server/sites";

/** Mall's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work; --ml-* are Mall's own. */
const THEMES = {
  dark: { bg: "#17120E", tx: "#F6EFE8", mu: "#B3A598", card: "#221B15", card2: "#2E241B", line: "rgba(255,255,255,.14)", phBg: "#2A2018", phDot: "rgba(255,255,255,.08)", shadow: "0 26px 70px rgba(0,0,0,.5)", act: "#FB923C", btn: "#F97316", btnt: "#1A0F06", ink: "#2E241B", inkTx: "#F6EFE8" },
  light: { bg: "#FFFFFF", tx: "#1F1B16", mu: "#6B6258", card: "#FFFFFF", card2: "#FBF2EA", line: "rgba(31,27,22,.13)", phBg: "#F1ECE6", phDot: "rgba(31,27,22,.10)", shadow: "0 22px 50px rgba(31,27,22,.14)", act: "#C2410C", btn: "#C2410C", btnt: "#FFFFFF", ink: "#26211B", inkTx: "#F7F2EC" },
} as const;

export function mallVars(site: PublishedSite): Record<string, string> {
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
    "--ml-ink": t.ink,
    "--ml-ink-tx": t.inkTx,
    "--hm-ink": t.ink,
    "--hm-ink-tx": t.inkTx,
  };
}
