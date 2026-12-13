"use client";

import { useId, type ReactNode } from "react";
import { COVER_H as H, COVER_W as W, coverColours, fitText, fontOf, placeIn, type CoverFont, type CoverSpec, type FittedText, type LayoutKey } from "@/lib/book-cover";
import type { BackLayoutKey, BookBack } from "@/lib/sermon-books";

export type BackLayout = Exclude<BackLayoutKey, "auto">;

export const BACK_LAYOUTS: { key: BackLayout; label: string; note: string }[] = [
  { key: "classic", label: "Classic", note: "The words, then the author, church at the foot" },
  { key: "centred", label: "Centred", note: "Calm and symmetrical" },
  { key: "quote", label: "Quote first", note: "An endorsement leads, then the words" },
  { key: "photo", label: "Author photo", note: "Your photo beside the bio" },
  { key: "band", label: "Colour band", note: "A colour strip echoes the front" },
  { key: "split", label: "Split", note: "Dark words, light author panel" },
];

/** Which back suits each front cover, used while the author has not chosen one. */
const FOR_FRONT: Record<LayoutKey, BackLayout> = {
  goldblack: "classic", cream: "centred", block: "band", minimal: "classic", behind: "quote", split: "split", editorial: "quote", arch: "photo", abstract: "band", bigtype: "centred", fullphoto: "photo", stripes: "band", frame: "centred", circle: "classic", siderule: "quote",
};

export const backLayoutOf = (spec: CoverSpec, back: Partial<BookBack>): BackLayout => {
  const own = BACK_LAYOUTS.find((l) => l.key === back.layout);
  return own ? own.key : FOR_FRONT[spec.layout] ?? "classic";
};

/** Letters for the blurb and the bio. A font that is all capitals is not used for paragraphs. */
function backFonts(spec: CoverSpec): { blurb: CoverFont; bio: CoverFont } {
  const tf = fontOf(spec.titleFont);
  const bf = fontOf(spec.bodyFont);
  const plain = fontOf("lora");
  const bio = bf.caps ? plain : bf;
  return { blurb: tf.caps ? bio : tf, bio };
}

/** The font keys the back cover is drawn with, so they can be copied into its print picture. */
export const backFontKeys = (spec: CoverSpec): string[] => {
  const f = backFonts(spec);
  return [f.blurb.key, f.bio.key];
};

const X = 64;
const lum = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const f = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
};
const height = (f: FittedText) => f.lines.length * f.size * f.lineHeight;

function Lines({ fit, x, y, font, fill, weight, opacity, anchor, italic }: { fit: FittedText; x: number; y: number; font: CoverFont; fill: string; weight?: number; opacity?: number; anchor?: "start" | "middle"; italic?: boolean }) {
  return (
    <>
      {fit.lines.map((l, i) => (
        <text key={i} x={x} y={y + i * fit.size * fit.lineHeight} textAnchor={anchor ?? "start"} fontFamily={font.family} fontWeight={weight ?? font.weight} fontStyle={italic ? "italic" : undefined} fontSize={fit.size} fill={fill} opacity={opacity}>{l}</text>
      ))}
    </>
  );
}

/** The ISBN and price box: a white panel with bars, like the ones printed on the back of a book. */
function Box({ x, y, isbn, price }: { x: number; y: number; isbn: string; price: string }) {
  const code = (isbn || "978").replace(/\D/g, "") || "978";
  const bars: { x: number; w: number }[] = [];
  let at = 18;
  for (let i = 0; at < 150; i++) {
    const w = 1 + ((code.charCodeAt(i % code.length) + i) % 3);
    bars.push({ x: at, w });
    at += w + 1 + ((i * 7) % 3);
  }
  return (
    <g>
      <rect x={x} y={y} width={170} height={price ? 104 : 90} fill="#ffffff" />
      {price && <text x={x + 18} y={y + 24} fontFamily="Arial, sans-serif" fontWeight={700} fontSize={14} fill="#1a1a1a">{price}</text>}
      {bars.map((b, i) => <rect key={i} x={x + b.x} y={y + (price ? 34 : 14)} width={b.w} height={44} fill="#1a1a1a" />)}
      <text x={x + 18} y={y + (price ? 94 : 84)} fontFamily="Arial, sans-serif" fontSize={11} fill="#444">{isbn ? `ISBN ${isbn}` : "ISBN"}</text>
    </g>
  );
}

/** The back cover, drawn as a picture the same size as the front, so what is seen is what is printed. */
export function BackCover({ spec, back: given, className }: { spec: CoverSpec; back: BookBack; className?: string }) {
  // A back cover saved with only some of its parts (for example just the blurb) still draws.
  const back = { blurb: given?.blurb ?? "", bio: given?.bio ?? "", church: given?.church ?? "", link: given?.link ?? "", quote: given?.quote ?? "", quoteBy: given?.quoteBy ?? "", isbn: given?.isbn ?? "", price: given?.price ?? "", layout: given?.layout };
  const uid = `bp${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const front = coverColours(spec);
  const pick = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
  const c = { ...front, bg: pick(given?.bg, front.bg), ink: pick(given?.ink, front.ink), accent: pick(given?.accent, front.accent), light: pick(given?.light, front.light) };
  const sc = Math.min(125, Math.max(80, Number(given?.size) || 100)) / 100;
  const aboutLabel = (given?.aboutLabel ?? "").trim().toUpperCase() || "ABOUT THE AUTHOR";
  const { blurb: tf, bio: bf } = backFonts(spec);
  const layout = backLayoutOf(spec, back);
  const blurb = back.blurb.trim();
  const bio = back.bio.trim();
  const church = back.church.trim();
  const link = back.link.trim();
  const quote = back.quote.trim();
  const showBox = Boolean(back.isbn.trim() || back.price.trim());
  const centre = layout === "centred";
  const anchor = centre ? "middle" : "start";
  const ax = centre ? W / 2 : X;
  const empty = !blurb && !bio && !church && !link;
  const textW = W - X * 2;
  const split = layout === "split";
  const splitY = 540;
  const lowInk = split ? (lum(c.bg) < lum(c.ink) ? c.bg : c.ink) : c.ink;
  const lowFill = split ? c.light : c.bg;
  const dark = lum(c.bg) < 0.5;

  const boxX = centre ? (W - 170) / 2 : W - X - 170;
  const boxY = H - 64 - (back.price.trim() ? 104 : 90);
  const footW = showBox && !centre ? W - X * 2 - 196 : textW;
  const footBottom = showBox && centre ? boxY - 30 : H - 64;
  const churchFit = church ? fitText(church, bf, { width: footW, maxLines: 2, maxSize: 14, minSize: 14, lineHeight: 1.3 }) : null;
  const linkFit = link ? fitText(link, bf, { width: footW, maxLines: 2, maxSize: 13, minSize: 13, lineHeight: 1.3 }) : null;
  const footH = (churchFit ? height(churchFit) : 0) + (linkFit ? height(linkFit) + 4 : 0);
  const footTop = footBottom - footH;

  const fit = (v: string, width: number, size: number, lines: number, f: CoverFont, lh = 1.5) => (v ? fitText(v, f, { width, maxLines: lines, maxSize: size * sc, minSize: size * sc, lineHeight: lh }) : null);

  let body: ReactNode = null;
  if (layout === "classic" || layout === "centred") {
    const by = 150;
    const bFit = fit(blurb, textW, 21, 12, tf);
    const end = bFit ? by + height(bFit) : by + 30;
    const gy = end + 40;
    const gFit = fit(bio, textW, 14, 10, bf, 1.65);
    body = (
      <>
        {centre ? <rect x={W / 2 - 7} y={86} width={14} height={14} fill={c.accent} transform={`rotate(45 ${W / 2} 93)`} /> : <rect x={X} y={90} width={44} height={3} fill={c.accent} />}
        {bFit ? <Lines fit={bFit} x={ax} y={by} font={tf} fill={c.ink} weight={tf.weight >= 700 ? 600 : tf.weight} anchor={anchor} /> : <text x={ax} y={by} textAnchor={anchor} fontFamily={bf.family} fontSize={14} fill={c.ink} opacity={0.5}>The words about this book go here.</text>}
        {gFit && (
          <>
            <text x={ax} y={gy} textAnchor={anchor} fontFamily={bf.family} fontWeight={700} fontSize={11} letterSpacing="0.22em" fill={c.accent}>{aboutLabel}</text>
            <Lines fit={gFit} x={ax} y={gy + 28} font={bf} fill={c.ink} weight={400} opacity={0.92} anchor={anchor} />
          </>
        )}
      </>
    );
  } else if (layout === "quote") {
    const qFit = quote ? fitText(quote, tf, { width: textW, maxLines: 6, maxSize: 30, minSize: 22, lineHeight: 1.4, italic: true }) : null;
    const qy = 250;
    const qEnd = qFit ? qy + height(qFit) : qy + 30;
    const by = qEnd + (back.quoteBy.trim() ? 78 : 50);
    const bFit = fit(blurb, textW, 18, 9, bf, 1.55);
    const gy = bFit ? by + height(bFit) + 24 : by;
    const gFit = fit(bio, textW, 14, 6, bf, 1.6);
    body = (
      <>
        <text x={X - 6} y={210} fontFamily="Georgia, serif" fontSize={150} fill={c.accent} opacity={0.9}>{"“"}</text>
        {qFit ? <Lines fit={qFit} x={X} y={qy} font={tf} fill={c.ink} weight={tf.weight >= 700 ? 500 : tf.weight} italic /> : <text x={X} y={qy} fontFamily={bf.family} fontSize={14} fill={c.ink} opacity={0.5}>A line from a review or an endorsement goes here.</text>}
        {back.quoteBy.trim() && <text x={X} y={qEnd + 14} fontFamily={bf.family} fontWeight={700} fontSize={13} letterSpacing="0.08em" fill={c.accent}>{`— ${back.quoteBy.trim()}`}</text>}
        <rect x={X} y={by - 34} width={44} height={3} fill={c.accent} />
        {bFit && <Lines fit={bFit} x={X} y={by} font={bf} fill={c.ink} weight={400} opacity={0.9} />}
        {gFit && <Lines fit={gFit} x={X} y={gy} font={bf} fill={c.ink} weight={400} opacity={0.65} />}
      </>
    );
  } else if (layout === "photo") {
    const r = 82;
    const cx = X + r;
    const cy = 150 + r / 2;
    const gW = W - X - (cx + r + 28);
    const gFit = fit(bio, gW, 14, 9, bf, 1.6);
    const by = cy + r + 70;
    const bFit = fit(blurb, textW, 21, 10, tf);
    const initials = (spec.author || "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    const pl = spec.photo ? placeIn(spec.photo, r * 2, r * 2) : null;
    body = (
      <>
        <clipPath id={uid}><circle cx={cx} cy={cy} r={r} /></clipPath>
        <circle cx={cx} cy={cy} r={r} fill={c.light} opacity={0.92} />
        {spec.photo && pl ? <image href={spec.photo.src} x={cx - r + pl.x} y={cy - r + pl.y} width={pl.w} height={pl.h} preserveAspectRatio="none" clipPath={`url(#${uid})`} /> : <text x={cx} y={cy + 16} textAnchor="middle" fontFamily={tf.family} fontWeight={tf.weight} fontSize={48} fill={c.bg} opacity={0.6}>{initials}</text>}
        <text x={cx + r + 28} y={cy - r + 18} fontFamily={bf.family} fontWeight={700} fontSize={11} letterSpacing="0.22em" fill={c.accent}>{aboutLabel}</text>
        {gFit && <Lines fit={gFit} x={cx + r + 28} y={cy - r + 46} font={bf} fill={c.ink} weight={400} opacity={0.92} />}
        <rect x={X} y={by - 44} width={44} height={3} fill={c.accent} />
        {bFit ? <Lines fit={bFit} x={X} y={by} font={tf} fill={c.ink} weight={tf.weight >= 700 ? 600 : tf.weight} /> : <text x={X} y={by} fontFamily={bf.family} fontSize={14} fill={c.ink} opacity={0.5}>The words about this book go here.</text>}
      </>
    );
  } else if (layout === "band") {
    const tFit = fitText(spec.title || " ", tf, { width: textW, maxLines: 3, maxSize: 44, minSize: 26, caps: tf.caps, lineHeight: 1.12, maxHeight: 150 });
    const by = 330;
    const bFit = fit(blurb, textW, 21, 10, tf);
    const gy = (bFit ? by + height(bFit) : by + 30) + 40;
    const gFit = fit(bio, textW, 14, 8, bf, 1.65);
    const onAccent = lum(c.accent) > 0.4 ? "#161616" : "#ffffff";
    body = (
      <>
        <rect x={0} y={0} width={W} height={248} fill={c.accent} />
        <Lines fit={tFit} x={X} y={96} font={tf} fill={onAccent} />
        {spec.author && <text x={X} y={218} fontFamily={bf.family} fontWeight={700} fontSize={13} letterSpacing="0.14em" fill={onAccent} opacity={0.85}>{spec.author.toUpperCase()}</text>}
        {bFit ? <Lines fit={bFit} x={X} y={by} font={tf} fill={c.ink} weight={tf.weight >= 700 ? 600 : tf.weight} /> : <text x={X} y={by} fontFamily={bf.family} fontSize={14} fill={c.ink} opacity={0.5}>The words about this book go here.</text>}
        {gFit && (
          <>
            <text x={X} y={gy} fontFamily={bf.family} fontWeight={700} fontSize={11} letterSpacing="0.22em" fill={c.accent}>{aboutLabel}</text>
            <Lines fit={gFit} x={X} y={gy + 28} font={bf} fill={c.ink} weight={400} opacity={0.92} />
          </>
        )}
      </>
    );
  } else {
    const by = 120;
    const bFit = fit(blurb, textW, 21, 12, tf);
    const gFit = fit(bio, textW, 14, 5, bf, 1.65);
    body = (
      <>
        <rect x={0} y={splitY} width={W} height={H - splitY} fill={lowFill} />
        <rect x={X} y={64} width={44} height={3} fill={c.accent} />
        {bFit ? <Lines fit={bFit} x={X} y={by} font={tf} fill={c.ink} weight={tf.weight >= 700 ? 600 : tf.weight} /> : <text x={X} y={by} fontFamily={bf.family} fontSize={14} fill={c.ink} opacity={0.5}>The words about this book go here.</text>}
        {gFit && (
          <>
            <text x={X} y={splitY + 58} fontFamily={bf.family} fontWeight={700} fontSize={11} letterSpacing="0.22em" fill={dark ? c.bg : c.accent}>{aboutLabel}</text>
            <Lines fit={gFit} x={X} y={splitY + 86} font={bf} fill={lowInk} weight={400} opacity={0.9} />
          </>
        )}
      </>
    );
  }

  const footInk = split ? lowInk : c.ink;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Back cover" style={{ display: "block" }}>
      <rect width={W} height={H} fill={c.bg} />
      {spec.background && <image href={spec.background.src} x={0} y={0} width={W} height={H} preserveAspectRatio="xMidYMid slice" opacity={0.22} />}
      {body}
      {empty && <text x={ax} y={H - 150} textAnchor={anchor} fontFamily={bf.family} fontSize={13} fill={footInk} opacity={0.5}>Add the words, a short bio and your publisher in the Back cover tab.</text>}
      {churchFit && <Lines fit={churchFit} x={ax} y={footTop + churchFit.size} font={bf} fill={footInk} weight={700} anchor={anchor} />}
      {linkFit && <Lines fit={linkFit} x={ax} y={footTop + (churchFit ? height(churchFit) + 4 : 0) + linkFit.size} font={bf} fill={footInk} weight={400} opacity={0.75} anchor={anchor} />}
      {showBox && <Box x={boxX} y={boxY} isbn={back.isbn.trim()} price={back.price.trim()} />}
    </svg>
  );
}
