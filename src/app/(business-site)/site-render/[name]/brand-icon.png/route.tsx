/* eslint-disable @next/next/no-img-element -- next/og draws this, not the browser */

import { ImageResponse } from "next/og";
import { brandOf, markColors, markSvg } from "@/lib/brand-mark";
import { getSite } from "@/lib/server/sites";

/**
 * name.rezlify.com/brand-icon.png: the icon a business made in the builder, as a 180px picture for
 * phone home screens (they can't use the SVG the browser tab gets). Live pages only.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const found = await getSite(name, null);
  if (found.kind !== "page") return new Response("Not found", { status: 404 });

  const site = found.site;
  const brand = brandOf(site.content.brand, site.shop.name);
  const mark = brand.mark;
  const accent = site.content.theme.accent ?? "#0B6B45";
  const { bg, bg2, fg } = markColors(mark, accent);
  // Phones round the corners themselves, so the background fills the square.
  const background = mark.bg === "gradient" ? `linear-gradient(135deg, ${bg}, ${bg2})` : mark.bg === "none" ? "#FFFFFF" : bg;
  const scale = Math.min(90, Math.max(40, mark.scale)) / 100;

  let inner: React.ReactElement;
  if (mark.kind === "icon") {
    const icon = markSvg({ ...mark, bg: "none", fg, scale: 100 }, accent);
    const px = Math.round(180 * scale);
    inner = <img src={`data:image/svg+xml,${encodeURIComponent(icon)}`} width={px} height={px} alt="" />;
  } else {
    const text = Array.from(mark.text.trim() || "R").slice(0, 3).join("");
    const len = Array.from(text).length;
    inner = <div style={{ fontSize: Math.round((len === 1 ? 86 : len === 2 ? 64 : 46) * scale * 1.8), fontWeight: 700, color: fg, letterSpacing: len > 1 ? -2 : 0 }}>{text}</div>;
  }

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background }}>{inner}</div>,
    { width: 180, height: 180, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
