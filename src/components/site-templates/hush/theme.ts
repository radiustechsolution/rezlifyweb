import type { PublishedSite } from "@/lib/server/sites";

/** Hush's colours for light or dark, with the owner's choices over them. Named like Anchor's (--an-*) so shared pieces work; --hu-* are Hush's own. */
const THEMES = {
  dark: { bg: "#14161A", tx: "#F3EFE8", mu: "#A7A39B", card: "#1C1F24", card2: "#262A30", line: "rgba(255,255,255,.12)", phBg: "#20242A", phDot: "rgba(255,255,255,.07)", shadow: "0 26px 70px rgba(0,0,0,.5)", act: "#E08A6E", btn: "#C65A3C", btnt: "#FFFFFF", ink: "#20242A", inkTx: "#F3EFE8", spark: "#E08A6E" },
  light: { bg: "#F6F3EE", tx: "#1B1D20", mu: "#6B6F75", card: "#FFFFFF", card2: "#ECE7DF", line: "rgba(27,29,32,.13)", phBg: "#E4DED4", phDot: "rgba(27,29,32,.09)", shadow: "0 22px 50px rgba(27,29,32,.13)", act: "#B14A2E", btn: "#B94E31", btnt: "#FFFFFF", ink: "#15171A", inkTx: "#F3EFE8", spark: "#E08A6E" },
} as const;

export function hushVars(site: PublishedSite): Record<string, string> {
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
    "--hu-ink": t.ink,
    "--hu-ink-tx": t.inkTx,
    "--hu-spark": t.spark,
    "--hm-ink": t.ink,
    "--hm-ink-tx": t.inkTx,
  };
}
