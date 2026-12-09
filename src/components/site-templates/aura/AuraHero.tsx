"use client";

import { useState, type ReactNode } from "react";

type Option = { name?: string; text?: string };

/** The opening: a headline, then a glass panel with a photo and a "what is wrong?" picker that leads to the quote form. A soft glow follows the mouse. */
export function AuraHero({
  badge,
  start,
  end,
  intro,
  primaryLabel,
  secondaryLabel,
  secondaryHref,
  trust,
  pickerTitle,
  pickerButton,
  options,
  quoteHref,
  photo,
  still,
}: {
  badge: string;
  start: string;
  end: string;
  intro: string;
  primaryLabel: string;
  secondaryLabel: string;
  secondaryHref: string;
  trust: string;
  pickerTitle: string;
  pickerButton: string;
  options: Option[];
  quoteHref: string;
  photo: ReactNode;
  still?: boolean;
}) {
  const [at, setAt] = useState({ x: 640, y: 220 });
  const [sel, setSel] = useState(0);
  const picked = options[Math.min(sel, options.length - 1)];
  // "?problem=" goes before any "#hash", so the quote form can fill in what was picked.
  const [path, hash] = quoteHref.split("#");
  const target = picked?.name ? `${path}${path.includes("?") ? "&" : "?"}problem=${encodeURIComponent(picked.name)}${hash ? `#${hash}` : ""}` : quoteHref;

  return (
    <section
      id="top"
      onMouseMove={still ? undefined : (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setAt({ x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) });
      }}
      className="an-bleed relative mt-2 pb-2 pt-10 md:pt-[84px]"
      style={{ backgroundImage: `radial-gradient(700px circle at ${at.x}px ${at.y}px, color-mix(in srgb, var(--au-g1) 14%, transparent), transparent 60%)` }}
    >
      <div className="mx-auto flex max-w-[1232px] flex-col items-center gap-6 px-3 text-center md:gap-7 md:px-6">
        {badge && (
          <span className="au-glass flex items-center gap-2.5 rounded-full px-[18px] py-[9px] text-sm" style={{ color: "var(--an-mu)" }}>
            <span className="au-dot size-2 rounded-full" style={{ background: "var(--au-g3)" }} aria-hidden="true" />
            {badge}
          </span>
        )}
        <h1 className="an-big m-0 text-[clamp(54px,11vw,132px)] leading-[.9]">
          {start}
          <br />
          <span className="au-grad">{end}</span>
        </h1>
        <p className="m-0 max-w-[560px] text-base leading-[1.6] md:text-xl" style={{ color: "var(--an-mu)" }}>{intro}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href={quoteHref} className="au-lift flex min-h-[56px] items-center gap-2.5 rounded-full px-7 text-base font-semibold no-underline md:min-h-[60px] md:px-8 md:text-[17px]" style={{ background: "var(--an-tx)", color: "var(--an-bg)" }}>
            {primaryLabel} <span aria-hidden="true">↗</span>
          </a>
          <a href={secondaryHref} className="au-glass au-lift flex min-h-[56px] items-center gap-2.5 rounded-full px-6 text-base font-semibold no-underline md:min-h-[60px] md:px-7 md:text-[17px]" {...(secondaryHref.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z" /></svg>
            {secondaryLabel}
          </a>
        </div>

        <div className={`au-glass mt-6 grid w-full gap-3 rounded-[28px] p-3 text-left md:mt-9 md:gap-4 md:rounded-[40px] md:p-4 ${picked ? "md:grid-cols-[1.2fr_1fr]" : ""}`}>
          <div className="relative min-h-[300px] overflow-hidden rounded-[20px] md:min-h-[440px] md:rounded-[28px]">
            {photo}
            {trust && (
              <span className="au-glass absolute left-3 top-3 flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold md:left-4 md:top-4">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--au-g3)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
                {trust}
              </span>
            )}
          </div>
          {picked && (
            <div className="flex flex-col gap-5 rounded-[20px] p-5 md:rounded-[28px] md:p-[30px]" style={{ background: "color-mix(in srgb, var(--an-bg) 45%, transparent)" }}>
              <h2 className="an-big m-0 text-[28px] leading-[1.05] md:text-[34px]" style={{ letterSpacing: "-0.04em" }}>{pickerTitle}</h2>
              <div className="flex flex-wrap gap-2" role="group" aria-label={pickerTitle}>
                {options.slice(0, 6).map((o, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={i === sel}
                    onClick={() => setSel(i)}
                    className="min-h-11 cursor-pointer rounded-full border px-4 text-[15px] font-semibold"
                    style={i === sel ? { background: "linear-gradient(135deg, var(--au-g1), var(--au-g2))", color: "var(--an-btnt)", borderColor: "transparent" } : { background: "color-mix(in srgb, var(--an-tx) 7%, transparent)", color: "var(--an-tx)", borderColor: "var(--an-line)", font: "inherit", fontWeight: 600 }}
                  >
                    {o.name}
                  </button>
                ))}
              </div>
              <p className="m-0 min-h-[50px] text-base leading-[1.55]" style={{ color: "var(--an-mu)" }}>{picked.text}</p>
              <a href={target} className="au-btn au-lift mt-auto flex min-h-14 items-center justify-between rounded-[18px] px-[22px] font-semibold no-underline">
                <span>{pickerButton}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
