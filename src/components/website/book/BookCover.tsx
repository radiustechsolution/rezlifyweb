"use client";

import { useId, useMemo } from "react";
import { COVER_H, COVER_W, coverColours, fitText, fontOf, placeIn, seeded, type CoverFont, type CoverSpec, type FittedText, type Placed } from "@/lib/book-cover";

const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
};
const mix = (hex: string, other: string, t: number) => {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(other.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
};

type TextProps = { fit: FittedText; x: number; y: number; font: CoverFont; fill: string; anchor?: "start" | "middle"; tracking?: number; italic?: boolean; opacity?: number; clip?: string; lastFill?: string };

/** Lines of text; y is the baseline of the first line. */
function Block({ fit, x, y, font, fill, anchor = "middle", tracking = 0, italic, opacity, clip, lastFill }: TextProps) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily={font.family} fontWeight={font.weight} fontSize={fit.size} letterSpacing={(tracking / 1000) * fit.size} fontStyle={italic ? "italic" : "normal"} fill={fill} opacity={opacity} clipPath={clip ? `url(#${clip})` : undefined}>
      {fit.lines.map((l, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : fit.size * fit.lineHeight} fill={lastFill && i === fit.lines.length - 1 && fit.lines.length > 1 ? lastFill : undefined}>{l}</tspan>
      ))}
    </text>
  );
}

/** Lines of text, and the second subtitle right under them when there is one. */
function Lines(p: TextProps) {
  const extra = p.fit.extra;
  if (!extra) return <Block {...p} />;
  const gap = (Math.max(1, p.fit.lines.length) - 1) * p.fit.size * p.fit.lineHeight + extra.size * extra.lineHeight + 4;
  /* Near the bottom, above the name, the pair moves up by as much as it would hang past the line, so the two never touch the name. */
  const lift = Math.max(0, p.y + gap - 822);
  return (
    <>
      <Block {...p} y={p.y - lift} />
      <Block {...p} fit={extra} y={p.y - lift + gap} />
    </>
  );
}

const bottomOf = (fit: FittedText, y: number) => y + (Math.max(1, fit.lines.length) - 1) * fit.size * fit.lineHeight;

function small(value: string, font: CoverFont, size: number, width: number, maxLines: number, caps = false, track = 0): FittedText {
  const fit = fitText(value, font, { width, maxLines: 99, maxSize: size, minSize: size, caps, lineHeight: 1.35, tracking: (track / 1000) * size });
  if (fit.lines.length > maxLines) {
    const lines = fit.lines.slice(0, maxLines);
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[\s.,;:]+$/, "")}…`;
    return { ...fit, lines };
  }
  return fit;
}

function Silhouette({ x, y, w, h, tone }: { x: number; y: number; w: number; h: number; tone: string }) {
  const cx = x + w / 2;
  const r = Math.min(w, h) * 0.17;
  return (
    <g fill={tone} data-placeholder="photo">
      <circle cx={cx} cy={y + h * 0.42} r={r} />
      <path d={`M${cx - w * 0.36} ${y + h}c0-${h * 0.3} ${w * 0.14}-${h * 0.42} ${w * 0.36}-${h * 0.42}s${w * 0.36} ${h * 0.12} ${w * 0.36} ${h * 0.42}z`} />
    </g>
  );
}

/** One picture drawn inside a frame. The frame's shape comes from the clip path. */
function Pic({ p, x, y, w, h, clip }: { p: Placed; x: number; y: number; w: number; h: number; clip: string }) {
  const pl = placeIn(p, w, h);
  return (
    <g clipPath={`url(#${clip})`}>
      <image href={p.src} x={x + pl.x} y={y + pl.y} width={pl.w} height={pl.h} preserveAspectRatio="none" />
    </g>
  );
}

function Effects({ spec, ink, accent, uid }: { spec: CoverSpec; ink: string; accent: string; uid: string }) {
  const e = spec.effects;
  const s = (k: keyof typeof e) => e[k] / 100;
  const bokeh = useMemo(() => {
    const r = seeded(11);
    return Array.from({ length: 26 }, () => ({ x: r() * COVER_W, y: r() * COVER_H, r: 18 + r() * 60, o: 0.12 + r() * 0.32 }));
  }, []);
  return (
    <g data-effects>
      {e.rays > 0 && (
        <g fill="#fff" opacity={s("rays")}>
          <polygon points="300,-60 20,720 170,720" opacity=".14" />
          <polygon points="300,-60 250,720 360,720" opacity=".2" />
          <polygon points="300,-60 430,720 590,720" opacity=".12" />
          <polygon points="300,-60 -80,420 -20,500" opacity=".1" />
        </g>
      )}
      {e.bokeh > 0 && <g fill={ink} opacity={s("bokeh") * 0.75}>{bokeh.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r={b.r} opacity={b.o * 0.5} />)}</g>}
      {e.waves > 0 && (
        <g opacity={s("waves")}>
          <path d={`M0 210C150 90 270 330 420 210S560 120 ${COVER_W} 180V0H0z`} fill={accent} opacity=".22" />
          <path d={`M0 360C180 210 330 480 ${COVER_W} 300V210C450 320 300 60 0 300z`} fill={accent} opacity=".16" />
          <path d={`M0 520C210 370 390 600 ${COVER_W} 450V330C420 450 240 240 0 450z`} fill={ink} opacity=".08" />
        </g>
      )}
      {e.lines > 0 && (
        <g opacity={s("lines")} fill="none" stroke={accent}>
          <g strokeWidth="1.2" opacity=".7">{[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1="0" y1={120 + i * 110} x2={COVER_W} y2={i * 110 - 20} />)}</g>
          <circle cx="470" cy="190" r="104" strokeWidth="1.6" />
          <circle cx="470" cy="190" r="66" strokeWidth="1" />
        </g>
      )}
      {e.smoke > 0 && (
        <g opacity={s("smoke")}>
          <path d={`M-30 180C120 60 210 270 360 150S570 90 ${COVER_W + 30} 210V0H-30z`} fill="#fff" opacity=".07" />
          <path d={`M-30 480C150 300 270 570 450 360S600 330 ${COVER_W + 30} 390V180C510 300 360 120 180 300S0 270-30 300z`} fill="#fff" opacity=".08" />
          <g fill="none" stroke={ink} strokeWidth="1.4" opacity=".5"><path d="M0 90C120 180 180 60 330 210S510 180 600 300" /><path d="M60 0C150 150 90 270 240 390S420 360 480 510" /><path d="M600 60C480 120 450 270 330 300" /></g>
        </g>
      )}
      {e.grain > 0 && (
        <>
          <filter id={`${uid}g`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="5" />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0" />
          </filter>
          <rect width={COVER_W} height={COVER_H} filter={`url(#${uid}g)`} opacity={s("grain") * 0.55} />
        </>
      )}
    </g>
  );
}

/** The cover, drawn from its description. `preview` shows a grey stand-in where a photo has not been added yet. */
export function BookCover({ spec, preview = false, className }: { spec: CoverSpec; preview?: boolean; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const c = coverColours(spec);
  const tf = fontOf(spec.titleFont);
  const bf = fontOf(spec.bodyFont);
  const tScale = Math.min(1.2, Math.max(0.7, (spec.titleSize ?? 100) / 100));
  const sScale = Math.min(1.2, Math.max(0.7, (spec.subtitleSize ?? 100) / 100));
  /* Smaller always fits. Bigger grows only as far as the room the layout was drawn with (a little more when it has no set limit), so the title never runs into the picture or the name. */
  const tfit = (value: string, font: CoverFont, o: Parameters<typeof fitText>[2]) => {
    if (tScale <= 1) return fitText(value, font, { ...o, maxSize: o.maxSize * tScale, minSize: Math.max(12, o.minSize * tScale) });
    const base = fitText(value, font, o);
    const room = (o.maxHeight ?? base.lines.length * base.size * base.lineHeight * 1.2) * (1 + (tScale - 1) * 0.4);
    const grown = fitText(value, font, { ...o, maxSize: o.maxSize * tScale, maxHeight: room });
    return grown.size >= base.size ? grown : base;
  };
  const caps = !!tf.caps;
  const photo = spec.showPhoto ? spec.photo : null;
  const wantsFrame = (photo !== null || preview) && spec.layout !== "abstract" && spec.showPhoto;
  const darkBg = lum(c.bg) < 0.5;
  const text = lum(c.bg) < lum(c.ink) ? c.bg : c.ink;
  const deepAccent = mix(c.accent, "#000000", lum(c.accent) > 0.45 ? 0.45 : 0.12);
  const paper = c.light;
  const tone = darkBg ? "#7d8791" : "#9aa3ab";

  const move = `translate(${spec.authorX ?? 0} ${spec.authorY ?? 0})`;
  const kicker = spec.kicker.trim() ? small(spec.kicker, bf, 15, 480, 1, true, 250) : null;
  const s2Scale = Math.min(1.2, Math.max(0.7, (spec.subtitle2Size ?? 100) / 100));
  const subOf = (value: string, scale: number, w: number, size: number, lines: number): FittedText | null => {
    if (!value.trim()) return null;
    if (scale <= 1) return small(value, bf, size * scale, w, lines);
    const f = fitText(value, bf, { width: w, maxLines: lines, maxSize: Math.round(size * scale), minSize: size, lineHeight: 1.35 });
    return f.lines.length <= lines ? f : small(value, bf, size, w, lines);
  };
  /* The subtitle is a little wider than before (not beside a picture), and a second subtitle sits right under it, taking one line of the room the subtitle had. */
  const sub = (w0: number, size = 19, lines = 2) => {
    const w = w0 >= 400 ? Math.min(Math.round(w0 * 1.15), 520) : w0;
    const two = (spec.subtitle2 ?? "").trim() !== "" && spec.subtitle.trim() !== "";
    const secondLines = lines >= 4 ? 2 : 1;
    const main = subOf(spec.subtitle, sScale, w, size, two ? Math.max(1, lines - secondLines) : lines);
    const second = subOf(spec.subtitle2 ?? "", s2Scale, w, Math.round(size * 0.95), two ? secondLines : 2);
    if (!main) return second;
    return second ? { ...main, extra: second } : main;
  };
  const author = spec.author.trim() ? small(spec.author, bf, 21, 480, 1, true, 300) : null;

  const content = (() => {
    switch (spec.layout) {
      case "goldblack": {
        const fit = tfit(spec.title, tf, { width: 500, maxLines: 3, maxSize: 96, minSize: 40, tracking: 4, caps: true, maxHeight: 280 });
        const y = 130 + fit.size;
        const end = bottomOf(fit, y);
        const sb = sub(440, 19, 2);
        return (
          <>
            {wantsFrame && (
              <>
                <clipPath id={`${uid}p`}><rect x="0" y="540" width="600" height="360" /></clipPath>
                <rect x="0" y="540" width="600" height="360" fill={mix(c.bg, "#808890", 0.25)} />
                {photo ? <Pic p={photo} x={0} y={540} w={600} h={360} clip={`${uid}p`} /> : <Silhouette x={150} y={560} w={300} h={340} tone={tone} />}
                <rect x="0" y="800" width="600" height="100" fill={c.bg} opacity=".78" />
              </>
            )}
            {kicker && <Lines fit={kicker} x={300} y={84} font={bf} fill={c.accent} tracking={300} />}
            <rect x="230" y="104" width="140" height="1.5" fill={c.accent} />
            <Lines fit={fit} x={300} y={y} font={tf} fill={c.ink} tracking={40} lastFill={c.accent} />
            {sb && <Lines fit={sb} x={300} y={end + 50} font={bf} fill={c.ink} opacity={0.82} />}
            {author && <g transform={move}><Lines fit={author} x={300} y={wantsFrame ? 862 : 830} font={bf} fill={c.ink} tracking={350} /></g>}
          </>
        );
      }
      case "cream": {
        const words = spec.title.trim().split(/\s+/);
        const head = words.length > 1 ? words.slice(0, -1).join(" ") : "";
        const last = words[words.length - 1] ?? "";
        const hf = head ? tfit(head, tf, { width: 480, maxLines: 2, maxSize: 66, minSize: 32, caps }) : null;
        const lf = tfit(last, tf, { width: 480, maxLines: 1, maxSize: 150, minSize: 54, caps });
        const hy = 160 + (hf?.size ?? 0);
        const ly = (hf ? bottomOf(hf, hy) : 150) + lf.size * 0.95;
        const sb = sub(480, 20, 3);
        const nameLen = author ? Math.max(...author.lines.map((l) => l.length), 1) : 1;
        const nameSize = Math.min(20, 430 / nameLen);
        const nameW = Math.min(480, Math.round(nameLen * nameSize + 48));
        return (
          <>
            {kicker && <Lines fit={kicker} x={60} y={92} anchor="start" font={bf} fill={text} tracking={250} opacity={0.75} />}
            {hf && <Lines fit={hf} x={60} y={hy} anchor="start" font={tf} fill={text} />}
            <Lines fit={lf} x={60} y={ly} anchor="start" font={tf} fill={deepAccent} />
            <rect x="60" y={ly + 26} width="480" height="1.2" fill={text} opacity=".7" />
            {sb && <Lines fit={sb} x={60} y={ly + 64} anchor="start" font={bf} fill={text} opacity={0.85} />}
            {wantsFrame && (
              <>
                <clipPath id={`${uid}p`}><rect x="330" y="530" width="210" height="270" /></clipPath>
                <rect x="330" y="530" width="210" height="270" fill={mix(paper, "#6f7780", 0.55)} />
                {photo ? <Pic p={photo} x={330} y={530} w={210} h={270} clip={`${uid}p`} /> : <Silhouette x={330} y={530} w={210} h={270} tone="#c9ced3" />}
              </>
            )}
            {author && (
              <g transform={move}>
                {spec.borders !== false && <rect x="60" y="822" width={nameW} height="52" fill="none" stroke={text} strokeWidth="1.4" />}
                <Lines fit={{ ...author, size: Math.min(author.size, nameSize) }} x={60 + nameW / 2} y={855} font={bf} fill={text} tracking={150} />
              </g>
            )}
          </>
        );
      }
      case "block": {
        const fit = tfit(spec.title, tf, { width: 488, maxLines: 4, maxSize: 96, minSize: 40, caps, maxHeight: 260 });
        const y = 120 + fit.size;
        const sb = sub(488, 18, 2);
        const w = author ? Math.min(520, author.lines[0].length * 15 + 56) : 0;
        return (
          <>
            {wantsFrame && (
              <>
                <clipPath id={`${uid}p`}><rect x="0" y="470" width="600" height="430" /></clipPath>
                <rect x="0" y="470" width="600" height="430" fill={mix(c.bg, "#808890", 0.35)} />
                {photo ? <Pic p={photo} x={0} y={470} w={600} h={430} clip={`${uid}p`} /> : <Silhouette x={150} y={490} w={300} h={410} tone={tone} />}
              </>
            )}
            {kicker && <Lines fit={kicker} x={56} y={84} anchor="start" font={bf} fill={c.accent} tracking={250} />}
            <Lines fit={fit} x={56} y={y} anchor="start" font={tf} fill={c.ink} lastFill={c.accent} />
            {sb && <Lines fit={sb} x={56} y={Math.min(bottomOf(fit, y) + 44, 436)} anchor="start" font={bf} fill={c.ink} opacity={0.85} />}
            {author && (
              <g transform={move}>
                <rect x="0" y="826" width={w} height="48" fill={c.ink} />
                <Lines fit={{ ...author, size: Math.min(author.size, 19) }} x={28} y={857} anchor="start" font={bf} fill={c.bg} tracking={150} />
              </g>
            )}
          </>
        );
      }
      case "minimal": {
        const fit = tfit(spec.title, tf, { width: 500, maxLines: 3, maxSize: 124, minSize: 52, caps: true, maxHeight: 300 });
        const y = 140 + fit.size;
        const sb = sub(440, 17, 2);
        return (
          <>
            {author && <g transform={move}><Lines fit={{ ...author, size: 16 }} x={300} y={80} font={bf} fill={text} tracking={350} opacity={0.8} /></g>}
            <Lines fit={fit} x={300} y={y} font={tf} fill={text} lastFill={deepAccent} />
            <rect x="270" y={bottomOf(fit, y) + 28} width="60" height="1.6" fill={text} />
            {wantsFrame && (
              <>
                <clipPath id={`${uid}p`}><circle cx="300" cy="676" r="140" /></clipPath>
                <circle cx="300" cy="676" r="140" fill={mix(paper, "#6f7780", 0.45)} />
                {photo ? <Pic p={photo} x={160} y={536} w={280} h={280} clip={`${uid}p`} /> : <Silhouette x={160} y={560} w={280} h={256} tone="#c9ced3" />}
              </>
            )}
            {sb && <Lines fit={sb} x={300} y={wantsFrame ? 866 : 700} font={bf} fill={text} opacity={0.8} />}
          </>
        );
      }
      case "behind": {
        const words = spec.title.trim().split(/\s+/).filter(Boolean);
        const big = words.length ? words[words.length - 1] : "";
        const head = words.slice(0, -1).join(" ");
        const bigFit = tfit(big, tf, { width: 560, maxLines: 1, maxSize: 240, minSize: 90, caps: true });
        const by = 150 + bigFit.size * 0.8;
        const headFit = head ? tfit(head, tf, { width: 500, maxLines: 2, maxSize: 38, minSize: 22, caps: true, tracking: 3, maxHeight: 90 }) : null;
        const sb = sub(480, 16, 1);
        let figure: React.ReactNode = null;
        if (spec.showPhoto && photo?.cut) {
          const ww = 570 * photo.zoom;
          const hh = (ww * photo.h) / photo.w;
          figure = <image href={photo.src} x={300 - ww / 2 + photo.x * 2.5} y={900 - hh + photo.y * 2} width={ww} height={hh} preserveAspectRatio="none" />;
        } else if (spec.showPhoto && photo) {
          figure = (
            <>
              <clipPath id={`${uid}p`}><rect x="70" y="300" width="460" height="450" /></clipPath>
              <Pic p={photo} x={70} y={300} w={460} h={450} clip={`${uid}p`} />
            </>
          );
        } else if (spec.showPhoto && preview) {
          figure = <Silhouette x={110} y={280} w={380} h={620} tone={tone} />;
        }
        return (
          <>
            {kicker && <Lines fit={kicker} x={300} y={70} font={bf} fill={c.ink} tracking={250} opacity={0.85} />}
            <Lines fit={bigFit} x={300} y={by} font={tf} fill={c.accent} />
            {figure}
            <rect x="0" y="745" width="600" height="155" fill={c.bg} opacity=".9" />
            {headFit && <Lines fit={headFit} x={300} y={786 + (headFit.lines.length > 1 ? 0 : 10)} font={tf} fill={c.ink} tracking={80} />}
            {sb && <Lines fit={sb} x={300} y={834} font={bf} fill={c.ink} opacity={0.82} />}
            {author && <g transform={move}><Lines fit={{ ...author, size: 19 }} x={300} y={872} font={bf} fill={c.ink} tracking={300} /></g>}
          </>
        );
      }
      case "split": {
        const fit = tfit(spec.title, tf, { width: 520, maxLines: 4, maxSize: 100, minSize: 42, caps, maxHeight: 330 });
        const y = 110 + fit.size;
        const a = author ? { ...author, size: 18 } : null;
        const sb = sub(460, 16, 1);
        const left = text === c.bg ? c.bg : c.bg;
        return (
          <>
            <clipPath id={`${uid}l`}><rect x="0" y="0" width="300" height="900" /></clipPath>
            <clipPath id={`${uid}r`}><rect x="300" y="0" width="300" height="900" /></clipPath>
            <Lines fit={fit} x={300} y={y} font={tf} fill={left} clip={`${uid}l`} lastFill={deepAccent} />
            <Lines fit={fit} x={300} y={y} font={tf} fill={c.ink} clip={`${uid}r`} lastFill={c.accent} />
            {wantsFrame && (
              <>
                <clipPath id={`${uid}p`}><path d="M180 790V560a120 120 0 01240 0v230z" /></clipPath>
                <path d="M180 790V560a120 120 0 01240 0v230z" fill={mix(c.bg, "#808890", 0.4)} />
                {photo ? <Pic p={photo} x={180} y={440} w={240} h={350} clip={`${uid}p`} /> : <Silhouette x={180} y={470} w={240} h={320} tone={tone} />}
              </>
            )}
            {a && <g transform={move}><Lines fit={a} x={300} y={846} font={bf} fill={left} tracking={300} clip={`${uid}l`} /><Lines fit={a} x={300} y={846} font={bf} fill={c.ink} tracking={300} clip={`${uid}r`} /></g>}
            {sb && <><Lines fit={sb} x={300} y={874} font={bf} fill={left} opacity={0.8} clip={`${uid}l`} /><Lines fit={sb} x={300} y={874} font={bf} fill={c.ink} opacity={0.8} clip={`${uid}r`} /></>}
          </>
        );
      }
      case "editorial": {
        const italic = tf.kind === "serif" && !caps;
        const fit = tfit(spec.title, tf, { width: 488, maxLines: 4, maxSize: 112, minSize: 48, italic, caps, maxHeight: 340 });
        const y = 150 + fit.size;
        const end = bottomOf(fit, y);
        const room = 556 - (end + 66);
        const wide = room > 90;
        const sb = wide ? sub(488, 19, Math.max(4, Math.min(6, Math.floor(room / 27)))) : sub(276, 19, 4);
        return (
          <>
            {kicker && <Lines fit={kicker} x={56} y={90} anchor="start" font={bf} fill={c.accent} tracking={250} />}
            <Lines fit={fit} x={56} y={y} anchor="start" font={tf} fill={c.ink} italic={italic} lastFill={c.accent} />
            <rect x="56" y={end + 30} width="64" height="2" fill={c.accent} />
            {sb && <Lines fit={sb} x={56} y={end + 66} anchor="start" font={bf} fill={c.ink} opacity={0.8} />}
            {wantsFrame && (
              <>
                {spec.borders !== false && <rect x="352" y="570" width="196" height="268" fill="none" stroke={c.accent} strokeWidth="1.4" />}
                <clipPath id={`${uid}p`}><rect x="340" y="582" width="196" height="268" /></clipPath>
                <rect x="340" y="582" width="196" height="268" fill={mix(c.bg, "#808890", 0.4)} />
                {photo ? <Pic p={photo} x={340} y={582} w={196} h={268} clip={`${uid}p`} /> : <Silhouette x={340} y={582} w={196} h={268} tone={tone} />}
              </>
            )}
            {author && <g transform={move}><Lines fit={{ ...author, size: 19 }} x={56} y={858} anchor="start" font={bf} fill={c.ink} tracking={300} /></g>}
          </>
        );
      }
      case "arch": {
        const fit = tfit(spec.title, tf, { width: 480, maxLines: 3, maxSize: 76, minSize: 36, caps, maxHeight: 190 });
        const y = 104 + fit.size;
        const sb = sub(440, 17, 1);
        const arch = "M110 790V520a190 190 0 01380 0v270z";
        return (
          <>
            {kicker && <Lines fit={kicker} x={300} y={62} font={bf} fill={c.accent} tracking={300} />}
            <Lines fit={fit} x={300} y={y} font={tf} fill={c.ink} lastFill={c.accent} />
            <clipPath id={`${uid}p`}><path d={arch} /></clipPath>
            <path d={arch} fill={wantsFrame ? mix(c.bg, "#808890", 0.4) : c.accent} opacity={wantsFrame ? 1 : 0.28} />
            {wantsFrame ? (photo ? <Pic p={photo} x={110} y={330} w={380} h={460} clip={`${uid}p`} /> : <Silhouette x={110} y={340} w={380} h={450} tone={tone} />) : <circle cx="300" cy="500" r="74" fill={c.accent} />}
            <path d="M92 790h416" stroke={c.accent} strokeWidth="2.4" />
            {sb && <Lines fit={sb} x={300} y={826} font={bf} fill={c.ink} opacity={0.8} />}
            {author && <g transform={move}><Lines fit={{ ...author, size: 19 }} x={300} y={866} font={bf} fill={c.ink} tracking={350} /></g>}
          </>
        );
      }
      case "bigtype": {
        const fit = tfit(spec.title, tf, { width: 490, maxLines: 5, maxSize: 150, minSize: 60, caps, maxHeight: 560 });
        const y = 150 + fit.size * 0.85;
        const end = bottomOf(fit, y);
        const sb = sub(480, 20, 3);
        return (
          <>
            {kicker && <Lines fit={kicker} x={56} y={92} anchor="start" font={bf} fill={c.accent} tracking={250} />}
            <Lines fit={fit} x={56} y={y} anchor="start" font={tf} fill={c.ink} lastFill={c.accent} />
            <rect x="56" y={end + 36} width="90" height="6" fill={c.accent} />
            {sb && <Lines fit={sb} x={56} y={end + 90} anchor="start" font={bf} fill={c.ink} opacity={0.82} />}
            {author && <g transform={move}><Lines fit={{ ...author, size: 20 }} x={56} y={846} anchor="start" font={bf} fill={c.ink} tracking={300} /></g>}
          </>
        );
      }
      case "fullphoto": {
        const fit = tfit(spec.title, tf, { width: 480, maxLines: 3, maxSize: 88, minSize: 38, caps, maxHeight: 230 });
        const sb = sub(480, 18, 2);
        const top = 560;
        const y = top + 56 + fit.size;
        const end = bottomOf(fit, y);
        return (
          <>
            {wantsFrame && (
              <>
                <clipPath id={`${uid}p`}><rect x="0" y="0" width="600" height="900" /></clipPath>
                <rect width="600" height="900" fill={mix(c.bg, "#808890", 0.3)} />
                {photo ? <Pic p={photo} x={0} y={0} w={600} h={900} clip={`${uid}p`} /> : <Silhouette x={120} y={80} w={360} h={520} tone={tone} />}
              </>
            )}
            <rect x="0" y={top} width="600" height={900 - top} fill={c.bg} opacity=".88" />
            <rect x="60" y={top + 34} width="60" height="3" fill={c.accent} />
            <Lines fit={fit} x={60} y={y} anchor="start" font={tf} fill={c.ink} />
            {sb && <Lines fit={sb} x={60} y={end + 38} anchor="start" font={bf} fill={c.ink} opacity={0.85} />}
            {author && <g transform={move}><Lines fit={{ ...author, size: 18 }} x={60} y={868} anchor="start" font={bf} fill={c.accent} tracking={300} /></g>}
          </>
        );
      }
      case "stripes": {
        const fit = tfit(spec.title, tf, { width: 460, maxLines: 4, maxSize: 92, minSize: 40, caps, maxHeight: 300 });
        const y = 360 + fit.size;
        const end = bottomOf(fit, y);
        const sb = sub(440, 19, 3);
        return (
          <>
            <rect x="0" y="0" width="600" height="46" fill={c.accent} />
            <rect x="0" y="64" width="600" height="14" fill={c.accent} opacity=".6" />
            <rect x="0" y="92" width="600" height="6" fill={c.accent} opacity=".35" />
            <rect x="0" y="802" width="600" height="6" fill={c.accent} opacity=".35" />
            <rect x="0" y="822" width="600" height="14" fill={c.accent} opacity=".6" />
            <rect x="0" y="854" width="600" height="46" fill={c.accent} />
            {kicker && <Lines fit={kicker} x={300} y={300} font={bf} fill={c.accent} tracking={300} />}
            <Lines fit={fit} x={300} y={y} font={tf} fill={c.ink} lastFill={c.accent} />
            {sb && <Lines fit={sb} x={300} y={end + 48} font={bf} fill={c.ink} opacity={0.82} />}
            {author && <g transform={move}><Lines fit={{ ...author, size: 19 }} x={300} y={760} font={bf} fill={c.ink} tracking={350} /></g>}
          </>
        );
      }
      case "frame": {
        const fit = tfit(spec.title, tf, { width: 380, maxLines: 4, maxSize: 78, minSize: 34, caps, maxHeight: 280 });
        const y = 330 + fit.size;
        const end = bottomOf(fit, y);
        const sb = sub(360, 18, 3);
        return (
          <>
            {spec.borders !== false && (
              <>
                <rect x="34" y="34" width="532" height="832" fill="none" stroke={c.accent} strokeWidth="3" />
                <rect x="48" y="48" width="504" height="804" fill="none" stroke={c.accent} strokeWidth="1" />
              </>
            )}
            {kicker && <Lines fit={kicker} x={300} y={250} font={bf} fill={c.accent} tracking={300} />}
            <rect x="270" y="272" width="60" height="2" fill={c.accent} />
            <Lines fit={fit} x={300} y={y} font={tf} fill={c.ink} />
            <path d={`M240 ${end + 38}h120`} stroke={c.accent} strokeWidth="1.5" />
            <circle cx="300" cy={end + 38} r="4" fill={c.accent} />
            {sb && <Lines fit={sb} x={300} y={end + 84} font={bf} fill={c.ink} opacity={0.82} />}
            {author && <g transform={move}><Lines fit={{ ...author, size: 18 }} x={300} y={790} font={bf} fill={c.ink} tracking={350} /></g>}
          </>
        );
      }
      case "circle": {
        const fit = tfit(spec.title, tf, { width: 480, maxLines: 3, maxSize: 76, minSize: 34, caps, maxHeight: 220 });
        const y = 560 + fit.size;
        const end = bottomOf(fit, y);
        const sb = sub(460, 18, 2);
        return (
          <>
            <circle cx="300" cy="270" r="190" fill={wantsFrame ? mix(c.bg, "#808890", 0.4) : c.accent} opacity={wantsFrame ? 1 : 0.9} />
            {wantsFrame && (
              <>
                <clipPath id={`${uid}p`}><circle cx="300" cy="270" r="190" /></clipPath>
                {photo ? <Pic p={photo} x={110} y={80} w={380} h={380} clip={`${uid}p`} /> : <Silhouette x={110} y={110} w={380} h={350} tone={tone} />}
              </>
            )}
            {spec.borders !== false && <circle cx="300" cy="270" r="206" fill="none" stroke={c.accent} strokeWidth="2" />}
            {kicker && <Lines fit={kicker} x={300} y={520} font={bf} fill={c.accent} tracking={300} />}
            <Lines fit={fit} x={300} y={y} font={tf} fill={c.ink} />
            {sb && <Lines fit={sb} x={300} y={end + 40} font={bf} fill={c.ink} opacity={0.82} />}
            {author && <g transform={move}><Lines fit={{ ...author, size: 19 }} x={300} y={856} font={bf} fill={c.ink} tracking={350} /></g>}
          </>
        );
      }
      case "siderule": {
        const fit = tfit(spec.title, tf, { width: 430, maxLines: 5, maxSize: 96, minSize: 42, caps, maxHeight: 440 });
        const y = 230 + fit.size;
        const end = bottomOf(fit, y);
        const sb = sub(420, 19, 3);
        return (
          <>
            <rect x="56" y="0" width="10" height="900" fill={c.accent} />
            <rect x="76" y="0" width="3" height="900" fill={c.accent} opacity=".5" />
            {kicker && <Lines fit={kicker} x={118} y={170} anchor="start" font={bf} fill={c.accent} tracking={250} />}
            <Lines fit={fit} x={118} y={y} anchor="start" font={tf} fill={c.ink} />
            {sb && <Lines fit={sb} x={118} y={end + 56} anchor="start" font={bf} fill={c.ink} opacity={0.82} />}
            {author && <g transform={move}><Lines fit={{ ...author, size: 20 }} x={118} y={846} anchor="start" font={bf} fill={c.ink} tracking={300} /></g>}
          </>
        );
      }
      case "abstract":
      default: {
        const fit = tfit(spec.title, tf, { width: 488, maxLines: 4, maxSize: 124, minSize: 52, caps, maxHeight: 360 });
        const y = 360 + fit.size;
        const end = bottomOf(fit, y);
        const sb = sub(488, 19, 3);
        return (
          <>
            <circle cx="470" cy="190" r="240" fill={c.accent} opacity=".2" />
            <circle cx="80" cy="780" r="270" fill={c.ink} opacity=".06" />
            <circle cx="450" cy="700" r="92" fill={c.accent} opacity=".95" />
            {kicker && <Lines fit={kicker} x={56} y={330} anchor="start" font={bf} fill={c.accent} tracking={250} />}
            <Lines fit={fit} x={56} y={y} anchor="start" font={tf} fill={c.ink} lastFill={c.accent} />
            {sb && <Lines fit={sb} x={56} y={end + 48} anchor="start" font={bf} fill={c.ink} opacity={0.82} />}
            {author && <g transform={move}><Lines fit={{ ...author, size: 20 }} x={56} y={860} anchor="start" font={bf} fill={c.ink} tracking={300} /></g>}
          </>
        );
      }
    }
  })();

  const paperLayout = spec.layout === "cream" || spec.layout === "minimal";
  const bg = spec.background;
  const bgPlace = bg ? placeIn(bg, COVER_W, COVER_H) : null;
  const showBg = bg !== null;
  const halves = spec.layout === "split" && !bg;

  return (
    <svg viewBox={`0 0 ${COVER_W} ${COVER_H}`} className={className} role="img" aria-label={`Cover of ${spec.title}`} style={{ display: "block" }} data-layout={spec.layout}>
      <clipPath id={`${uid}c`}><rect width={COVER_W} height={COVER_H} /></clipPath>
      <g clipPath={`url(#${uid}c)`}>
        <rect width={COVER_W} height={COVER_H} fill={paperLayout ? paper : c.bg} />
        {showBg && bg && bgPlace && (
          <>
            <image href={bg.src} x={bgPlace.x} y={bgPlace.y} width={bgPlace.w} height={bgPlace.h} preserveAspectRatio="none" />
            <rect width={COVER_W} height={COVER_H} fill={bg.dim >= 0 ? "#000" : "#fff"} opacity={Math.abs(bg.dim) / 100} />
          </>
        )}
        {halves && (
          <>
            <rect width="300" height="900" fill={paper} />
            <rect x="300" width="300" height="900" fill={c.bg} />
          </>
        )}
        <Effects spec={spec} ink={paperLayout ? text : c.ink} accent={paperLayout ? deepAccent : c.accent} uid={uid} />
        {content}
      </g>
    </svg>
  );
}
