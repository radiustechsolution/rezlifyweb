"use client";

import { isFolio } from "@/lib/folio";
import { useState } from "react";
import type { MySite, saveSite } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { fieldClass, smallButton } from "./Group";

type Save = Parameters<typeof saveSite>[0];

const SWATCHES = [
  { name: "White", hex: "#FFFFFF" },
  { name: "Soft grey", hex: "#F1F2F4" },
  { name: "Slate", hex: "#2B3440" },
  { name: "Charcoal", hex: "#1B1D21" },
  { name: "Navy", hex: "#14263F" },
  { name: "Deep green", hex: "#17352B" },
] as const;

const PARTS = [
  { key: "tagline", label: "About line", hint: "The short line under your name" },
  { key: "menu", label: "Page links", hint: "Home, About, Contact…" },
  { key: "contact", label: "Phone and email", hint: "And your address, where the design shows it" },
  { key: "social", label: "Social links", hint: "The ones you filled in" },
] as const;

type Part = (typeof PARTS)[number]["key"];

/** Colour, what shows, extra links and the copyright line for the website's footer. */
export function FooterGroup({ site, busy, onSave }: { site: MySite; busy: boolean; onSave: (input: Save) => Promise<void> }) {
  const f = site.footer ?? {};
  const [bg, setBg] = useState<string>(f.bg ?? "");
  const [layout, setLayout] = useState<"columns" | "centered" | "big">(f.layout ?? "columns");
  const [shown, setShown] = useState<Record<Part, boolean>>({ tagline: f.show?.tagline !== false, menu: f.show?.menu !== false, contact: f.show?.contact !== false, social: f.show?.social !== false });
  const [tagline, setTagline] = useState(f.tagline ?? "");
  const [copyright, setCopyright] = useState(f.copyright ?? "");
  const [hideBadge, setHideBadge] = useState(f.badge?.hide === true);
  const [badgeText, setBadgeText] = useState(f.badge?.text ?? "");
  const [badgeUrl, setBadgeUrl] = useState(f.badge?.url ?? "");
  const [links, setLinks] = useState<{ label: string; url: string }[]>(f.links ?? []);

  const setLink = (i: number, patch: Partial<{ label: string; url: string }>) => setLinks(links.map((l, k) => (k === i ? { ...l, ...patch } : l)));

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        const show = Object.fromEntries(PARTS.map((p) => [p.key, shown[p.key]]));
        void onSave({
          footer: {
            bg: bg || undefined,
            layout: site.templateKey === "hearth" || site.templateKey === "cornerstone" || site.templateKey === "lumen" || site.templateKey === "beacon" || isFolio(site.templateKey) ? layout : undefined,
            tagline: tagline.trim() || undefined,
            copyright: copyright.trim() || undefined,
            show,
            badge: hideBadge ? { hide: true } : badgeText.trim() || badgeUrl.trim() ? { text: badgeText.trim() || undefined, url: badgeUrl.trim() || undefined } : undefined,
            links: links.filter((l) => l.label.trim() && l.url.trim()).map((l) => ({ label: l.label.trim(), url: l.url.trim() })),
          },
        });
      }}
    >
      {(site.templateKey === "hearth" || site.templateKey === "cornerstone" || site.templateKey === "lumen" || site.templateKey === "beacon" || isFolio(site.templateKey)) && (
        <div>
          <p className="m-0 text-sm font-semibold">Footer style</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {([["columns", "Columns"], ["centered", "Centred and quiet"], ["big", "Big name and columns"]] as const).map(([key, name]) => (
              <button key={key} type="button" aria-pressed={layout === key} onClick={() => setLayout(key)} className={cn("rounded-full border px-4 py-2 text-[13px] font-semibold", layout === key ? "border-brand-500 bg-brand-500/10 text-ink" : "border-line-strong text-muted hover:text-ink")}>
                {name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="m-0 text-sm font-semibold">Background colour</p>
        <p className="m-0 text-[13px] text-muted">The words turn light or dark by themselves so they stay easy to read.</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {SWATCHES.map((s) => (
            <button key={s.hex} type="button" title={s.name} aria-label={s.name} aria-pressed={bg === s.hex} onClick={() => setBg(s.hex)} className={cn("size-9 rounded-[10px] border", bg === s.hex ? "border-ink ring-2 ring-ink/30" : "border-line-strong")} style={{ background: s.hex }} />
          ))}
          <input type="color" aria-label="Pick a colour" value={bg || "#888888"} onChange={(e) => setBg(e.target.value.toUpperCase())} className="size-9 cursor-pointer rounded-[10px] border border-line-strong bg-card p-0.5" />
          {bg && (
            <button type="button" onClick={() => setBg("")} className="text-[13px] font-semibold text-muted hover:text-ink">
              Use the design&apos;s own
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="m-0 text-sm font-semibold">What shows</p>
        <ul className="m-0 mt-1.5 list-none space-y-1 p-0">
          {PARTS.map((p) => (
            <li key={p.key}>
              <label className="flex cursor-pointer items-start gap-3 rounded-[10px] px-1 py-1.5 hover:bg-brand-50">
                <input type="checkbox" checked={shown[p.key]} onChange={(e) => setShown({ ...shown, [p.key]: e.target.checked })} className="mt-0.5 size-[18px] accent-brand-500" />
                <span>
                  <span className="block text-[14px] font-medium">{p.label}</span>
                  <span className="block text-[12px] text-muted">{p.hint}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <label className="block">
        <span className="text-[13px] font-semibold">Footer about line</span>
        <input className={cn(fieldClass, "mt-1")} value={tagline} maxLength={160} placeholder={site.tagline ?? "Leave blank to use your one line about you"} onChange={(e) => setTagline(e.target.value)} />
      </label>

      <div>
        <p className="m-0 text-[13px] font-semibold">Extra links</p>
        <p className="m-0 text-[12px] text-muted">For things like your privacy policy or terms. Use the full address, starting https://</p>
        <ul className="m-0 mt-2 list-none space-y-2 p-0">
          {links.map((l, i) => (
            <li key={i} className="flex items-center gap-2">
              <input className={cn(fieldClass, "w-[38%] min-w-0")} aria-label="Link name" value={l.label} maxLength={40} placeholder="Privacy" onChange={(e) => setLink(i, { label: e.target.value })} />
              <input className={cn(fieldClass, "min-w-0 flex-1")} aria-label="Link address" value={l.url} placeholder="https://" onChange={(e) => setLink(i, { url: e.target.value })} />
              <button type="button" aria-label="Remove link" onClick={() => setLinks(links.filter((_, k) => k !== i))} className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-muted hover:bg-brand-50 hover:text-ink">
                ×
              </button>
            </li>
          ))}
        </ul>
        {links.length < 6 && (
          <button type="button" onClick={() => setLinks([...links, { label: "", url: "" }])} className={cn(smallButton, "mt-2")}>
            Add a link
          </button>
        )}
      </div>

      <label className="block">
        <span className="text-[13px] font-semibold">Copyright line</span>
        <input className={cn(fieldClass, "mt-1")} value={copyright} maxLength={120} placeholder={`© ${site.title}`} onChange={(e) => setCopyright(e.target.value)} />
      </label>

      <div>
        <p className="m-0 text-sm font-semibold">Small credit line</p>
        <p className="m-0 text-[13px] text-muted">The line at the bottom that says “Website by Rezlify”. Change the words, point it at your own link, or turn it off. It costs nothing either way.</p>
        <label className="mt-2 flex cursor-pointer items-center gap-3 rounded-[10px] px-1 py-1.5 hover:bg-brand-500/10">
          <input type="checkbox" checked={!hideBadge} onChange={(e) => setHideBadge(!e.target.checked)} className="size-[18px] accent-brand-500" />
          <span className="text-[14px] font-medium">Show the credit line</span>
        </label>
        {!hideBadge && (
          <div className="mt-2 space-y-2">
            <input className={cn(fieldClass, "w-full")} aria-label="Credit line words" value={badgeText} maxLength={40} placeholder="Website by Rezlify" onChange={(e) => setBadgeText(e.target.value)} />
            <input className={cn(fieldClass, "w-full")} aria-label="Credit line link" value={badgeUrl} placeholder="https://rezlify.com" onChange={(e) => setBadgeUrl(e.target.value)} />
          </div>
        )}
      </div>

      <button type="submit" data-save="form" disabled={busy} className="inline-flex h-10 w-full items-center justify-center rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
        {busy ? "Saving…" : "Save footer"}
      </button>
    </form>
  );
}
