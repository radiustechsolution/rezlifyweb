"use client";

import { useEffect } from "react";
import {
  BUTTONS,
  CORNERS,
  FONT_PAIRS,
  inkOn,
  QUICK_ACTIONS,
  QUICK_ACTION_OFF,
  SPACINGS,
  styleOf,
  TEXTURES,
  type FontPair,
  type QuickAction,
  type QuickActionKind,
  type SiteStyle,
} from "@/lib/site-style";
import type { SiteContent } from "@/lib/sites";
import { cn } from "@/lib/utils";

const label = "mb-1.5 block text-sm font-semibold";

/** Loads every pair's fonts once, so the font cards can show themselves. */
function useFontPreviews() {
  useEffect(() => {
    const id = "rz-font-previews";
    if (document.getElementById(id)) return;
    const families = Object.values(FONT_PAIRS)
      .flatMap((p) => p.google)
      .filter((f, i, all) => all.indexOf(f) === i)
      .map((f) => `family=${f}`)
      .join("&");
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    document.head.appendChild(link);
  }, []);
}

/** A row of choices; "Auto" (the template's own) first. */
function Choices<T extends string>({ value, items, onChange, render }: { value: T; items: { key: T; title: string }[]; onChange: (v: T) => void; render?: (key: T, on: boolean) => React.ReactNode }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it) => {
        const on = value === it.key;
        return (
          <button
            key={it.key}
            type="button"
            onClick={() => onChange(it.key)}
            aria-pressed={on}
            className={cn("inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px] font-semibold transition", on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30")}
          >
            {render?.(it.key, on)}
            {it.title}
          </button>
        );
      })}
    </div>
  );
}

const AUTO = { title: "Template's own" };

/**
 * Style: fonts, corners, buttons, texture and spacing. Every choice has "Template's own", so
 * nothing changes until the owner picks something.
 */
export function StylePanel({ draft, onChange, accent }: { draft: SiteContent; onChange: (style: Partial<SiteStyle>) => void; accent: string }) {
  useFontPreviews();
  const s = styleOf(draft.theme);
  const changed = Object.values(s).some((v) => v !== "auto");

  return (
    <div className="space-y-5">
      <div>
        <span className={label}>Fonts</span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChange({ font: "auto" })}
            className={cn("rounded-xl border p-3 text-left", s.font === "auto" ? "border-ink bg-sand" : "border-line hover:border-ink/30")}
          >
            <span className="block text-[22px] font-bold leading-none">Aa</span>
            <span className="mt-2 block text-xs font-bold">{AUTO.title}</span>
            <span className="block text-[11px] text-muted">Chosen by the template</span>
          </button>
          {(Object.keys(FONT_PAIRS) as Exclude<FontPair, "auto">[]).map((k) => {
            const f = FONT_PAIRS[k];
            const on = s.font === k;
            return (
              <button key={k} type="button" onClick={() => onChange({ font: k })} className={cn("rounded-xl border p-3 text-left", on ? "border-ink bg-sand" : "border-line hover:border-ink/30")}>
                <span className="block text-[22px] leading-none" style={{ fontFamily: `"${f.head}", system-ui`, fontWeight: f.headWeight }}>
                  Aa
                </span>
                <span className="mt-2 block text-xs font-bold" style={{ fontFamily: `"${f.body}", system-ui` }}>
                  {f.title}
                </span>
                <span className="block text-[11px] text-muted">{f.head === f.body ? f.head : `${f.head} + ${f.body}`}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className={label}>Corners</span>
        <Choices
          value={s.corners}
          items={[{ key: "auto", ...AUTO }, ...(Object.keys(CORNERS) as (keyof typeof CORNERS)[]).map((k) => ({ key: k, title: CORNERS[k].title }))]}
          onChange={(corners) => onChange({ corners })}
          render={(k, on) => (k === "auto" ? null : <span className={cn("h-3.5 w-3.5 border-2", on ? "border-white" : "border-ink")} style={{ borderRadius: CORNERS[k].sm === "2px" ? 1 : CORNERS[k].sm === "8px" ? 4 : 8 }} />)}
        />
      </div>

      <div>
        <span className={label}>Buttons</span>
        <Choices
          value={s.buttons}
          items={[{ key: "auto", ...AUTO }, ...(Object.keys(BUTTONS) as (keyof typeof BUTTONS)[]).map((k) => ({ key: k, title: BUTTONS[k].title }))]}
          onChange={(buttons) => onChange({ buttons })}
        />
        {/* What the main button will look like. */}
        <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-sand p-3">
          <span
            className="inline-flex h-9 items-center px-4 text-[13px] font-semibold"
            style={{
              borderRadius: s.buttons === "auto" ? 10 : BUTTONS[s.buttons].radius,
              ...(s.buttons === "outline" ? { boxShadow: `inset 0 0 0 1.5px ${accent}`, color: accent } : { background: accent, color: inkOn(accent) }),
            }}
          >
            Book now
          </span>
          <span className="text-xs text-muted">Preview</span>
        </div>
      </div>

      <div>
        <span className={label}>Background texture</span>
        <div className="grid grid-cols-3 gap-2">
          {[{ key: "auto" as const, title: "Template's" }, ...(Object.keys(TEXTURES) as (keyof typeof TEXTURES)[]).map((k) => ({ key: k, title: TEXTURES[k].title }))].map((t) => {
            const on = s.texture === t.key;
            return (
              <button key={t.key} type="button" onClick={() => onChange({ texture: t.key })} className={cn("overflow-hidden rounded-xl border text-left", on ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink/30")}>
                <span
                  className={cn("block h-12 bg-white", t.key !== "auto" && t.key !== "none" && `rz-tex-${t.key}`)}
                  style={{ ["--bz-ink" as string]: "#0E1726" }}
                />
                <span className="block border-t border-line px-2 py-1.5 text-[12px] font-semibold">{t.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className={label}>Spacing</span>
        <Choices
          value={s.spacing}
          items={[{ key: "auto", ...AUTO }, ...(Object.keys(SPACINGS) as (keyof typeof SPACINGS)[]).map((k) => ({ key: k, title: SPACINGS[k].title }))]}
          onChange={(spacing) => onChange({ spacing })}
        />
      </div>

      {changed ? (
        <button type="button" onClick={() => onChange({ font: "auto", corners: "auto", buttons: "auto", texture: "auto", spacing: "auto" })} className="text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink">
          Back to the template&apos;s style
        </button>
      ) : null}
    </div>
  );
}

/**
 * The quick action button: on or off, what it opens, what it says and its colour.
 * An empty number or email uses the one from Contact.
 */
export function QuickActionEditor({ draft, onChange, kinds }: { draft: SiteContent; onChange: (qa: QuickAction) => void; kinds?: QuickActionKind[] }) {
  const qa: QuickAction = draft.quickAction ?? { ...QUICK_ACTION_OFF, on: Boolean(draft.contact.whatsapp) };
  const spec = QUICK_ACTIONS[qa.action];
  const color = qa.color ?? spec.color;
  const set = (patch: Partial<QuickAction>) => onChange({ ...qa, ...patch });
  const list = kinds ?? (Object.keys(QUICK_ACTIONS) as QuickActionKind[]);
  const missing = qa.on && spec.needsValue && !qa.value?.trim();

  return (
    <div className="space-y-4">
      <label className="flex items-center justify-between gap-3 rounded-xl border border-line p-3">
        <span>
          <span className="block text-sm font-bold">Show the button</span>
          <span className="block text-xs text-muted">In the menu, the top of the page and the bar on phones.</span>
        </span>
        <input type="checkbox" checked={qa.on} onChange={(e) => set({ on: e.target.checked })} className="h-5 w-5 accent-ink" />
      </label>

      {qa.on ? (
        <>
          <div>
            <span className={label}>What it opens</span>
            <div className="flex flex-wrap gap-1.5">
              {list.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => set({ action: k, value: null, color: null })}
                  aria-pressed={qa.action === k}
                  className={cn("rounded-lg border px-3 py-2 text-[13px] font-semibold", qa.action === k ? "border-ink bg-ink text-white" : "border-line hover:border-ink/30")}
                >
                  {QUICK_ACTIONS[k].title}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={label} htmlFor="qa-value">
              {qa.action === "link" ? "Link" : qa.action === "email" ? "Email" : qa.action === "instagram" || qa.action === "telegram" ? "Username" : "Number"}
            </label>
            <input
              id="qa-value"
              value={qa.value ?? ""}
              onChange={(e) => set({ value: e.target.value })}
              placeholder={spec.placeholder}
              className={cn("h-11 w-full rounded-xl border bg-white px-3.5 text-[15px] outline-none focus:border-ink", missing ? "border-danger-500" : "border-line")}
            />
            <p className={cn("mt-1 text-xs", missing ? "text-danger-600" : "text-muted")}>{missing ? `Add it to show the button. ${spec.hint}` : spec.hint}</p>
          </div>

          <div>
            <label className={label} htmlFor="qa-label">
              Button text
            </label>
            <input
              id="qa-label"
              value={qa.label ?? ""}
              maxLength={24}
              onChange={(e) => set({ label: e.target.value })}
              placeholder={spec.label}
              className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-[15px] outline-none focus:border-ink"
            />
          </div>

          <div>
            <span className={label}>Colour</span>
            <div className="flex items-center gap-2">
              <label className="relative h-10 w-10 shrink-0 cursor-pointer overflow-hidden rounded-full ring-1 ring-line" style={{ background: color }}>
                <input type="color" value={color} onChange={(e) => set({ color: e.target.value.toUpperCase() })} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Button colour" />
              </label>
              <input
                value={qa.color ?? ""}
                onChange={(e) => {
                  const v = e.target.value.trim();
                  set({ color: v === "" ? null : v.startsWith("#") ? v.toUpperCase() : `#${v.toUpperCase()}` });
                }}
                placeholder={spec.color}
                maxLength={7}
                className="h-10 w-28 rounded-xl border border-line bg-white px-3 font-mono text-sm uppercase outline-none focus:border-ink"
              />
              {qa.color ? (
                <button type="button" onClick={() => set({ color: null })} className="text-xs font-semibold text-muted underline underline-offset-4">
                  Reset
                </button>
              ) : null}
            </div>
            <div className="mt-3 rounded-xl bg-sand p-3">
              <span className="inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold" style={{ background: color, color: inkOn(color) }}>
                {qa.label?.trim() || spec.label}
              </span>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
