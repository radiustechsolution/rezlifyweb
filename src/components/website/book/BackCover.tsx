"use client";

import { COVER_H, COVER_W, coverColours, fitText, fontOf, type CoverFont, type CoverSpec } from "@/lib/book-cover";
import type { BookBack } from "@/lib/sermon-books";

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

/** The back cover, drawn as a picture the same size as the front, so what is seen is what is printed. */
export function BackCover({ spec, back: given, className }: { spec: CoverSpec; back: BookBack; className?: string }) {
  // A back cover saved with only some of its parts (for example just the blurb) still draws.
  const back: BookBack = { blurb: given?.blurb ?? "", bio: given?.bio ?? "", church: given?.church ?? "", link: given?.link ?? "" };
  const c = coverColours(spec);
  const { blurb: tf, bio: bf } = backFonts(spec);
  const X = 64;
  const W = COVER_W - X * 2;
  const blurb = back.blurb.trim();
  const bio = back.bio.trim();
  const blurbFit = blurb ? fitText(blurb, tf, { width: W, maxLines: 12, maxSize: 21, minSize: 21, lineHeight: 1.5 }) : null;
  const bioFit = bio ? fitText(bio, bf, { width: W, maxLines: 10, maxSize: 14, minSize: 14, lineHeight: 1.65 }) : null;
  const blurbY = 150;
  const blurbEnd = blurbFit ? blurbY + blurbFit.lines.length * 21 * 1.5 : blurbY + 30;
  const bioY = blurbEnd + 52;
  const empty = !blurb && !bio && !back.church && !back.link;

  return (
    <svg viewBox={`0 0 ${COVER_W} ${COVER_H}`} className={className} role="img" aria-label="Back cover" style={{ display: "block" }}>
      <rect width={COVER_W} height={COVER_H} fill={c.bg} />
      {spec.background && <image href={spec.background.src} x={0} y={0} width={COVER_W} height={COVER_H} preserveAspectRatio="xMidYMid slice" opacity={0.22} />}
      <rect x={X} y={90} width={44} height={3} fill={c.accent} />
      {blurbFit ? (
        blurbFit.lines.map((l, i) => (
          <text key={i} x={X} y={blurbY + i * 21 * 1.5} fontFamily={tf.family} fontWeight={tf.weight >= 700 ? 600 : tf.weight} fontSize={21} fill={c.ink}>{l}</text>
        ))
      ) : (
        <text x={X} y={blurbY} fontFamily={bf.family} fontSize={14} fill={c.ink} opacity={0.5}>The words about this book go here.</text>
      )}
      {bioFit && (
        <>
          <text x={X} y={bioY} fontFamily={bf.family} fontWeight={700} fontSize={11} letterSpacing="0.22em" fill={c.accent}>ABOUT THE AUTHOR</text>
          {bioFit.lines.map((l, i) => (
            <text key={i} x={X} y={bioY + 28 + i * 14 * 1.65} fontFamily={bf.family} fontWeight={400} fontSize={14} fill={c.ink} opacity={0.92}>{l}</text>
          ))}
        </>
      )}
      {empty && <text x={X} y={blurbY + 40} fontFamily={bf.family} fontSize={13} fill={c.ink} opacity={0.45}>Add the blurb, a short bio and your church in the Back cover tab.</text>}
      {back.church && <text x={X} y={COVER_H - 90} fontFamily={bf.family} fontWeight={700} fontSize={13} letterSpacing="0.06em" fill={c.ink}>{back.church}</text>}
      {back.link && <text x={X} y={COVER_H - 66} fontFamily={bf.family} fontWeight={400} fontSize={13} fill={c.ink} opacity={0.75}>{back.link}</text>}
    </svg>
  );
}
