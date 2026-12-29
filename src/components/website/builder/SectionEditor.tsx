"use client";

import { useState } from "react";
import { BOOK_PAGE_PARTS, BOOK_PAGE_STYLES } from "@/lib/book-page-parts";
import { buttonsFor, hasWidthChoice, listFor, MAX_SECTION_PHOTOS, MOVING_PARTS, photoSlotsFor, SECTION_TYPES, uploadSitePhoto, variantsFor, type PhotoSlot, type SiteSection, type saveSection } from "@/lib/site-builder";
import { borrowedBoxes } from "@/lib/borrowed-looks";
import { isPrayer, sectionName } from "@/lib/named-sections";
import { cn } from "@/lib/utils";
import { ListEditor } from "../ListEditor";
import { AlbumPicker } from "./AlbumPicker";
import { ProductPicker } from "./ProductPicker";
import { SaleProductPicker } from "./SaleProductPicker";
import { SignupPicker } from "./SignupPicker";
import { IconColor } from "./IconColor";
import { StockPhotoPicker } from "./StockPhotoPicker";
import { ButtonEditor } from "./ButtonEditor";
import { Ico } from "./icons";
import { fieldClass, Group, Panel } from "./Group";

function joinNames(names: string[]): string {
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

type Change = Parameters<typeof saveSection>[1];

export function sectionLabel(type: string): string {
  return SECTION_TYPES.find((t) => t.type === type)?.label ?? type;
}

/** A short line that tells one section from another in a list: its first piece of text. */
export function sectionSummary(section: SiteSection): string {
  for (const value of Object.values(section.content)) {
    if (typeof value === "string" && value.trim() && !/^(https?:)?\//.test(value)) return value.trim().replace(/\s+/g, " ").slice(0, 48);
  }
  return "";
}

/** The word boxes of the house agent's sections, shown even when the section was made as another look. */
function homeBoxes(type: string, variant: string): Record<string, string> {
  const keys = type === "hero" && variant === "finder" ? ["headline", "intro"] : type === "hero" && variant === "onehome" ? ["eyebrow", "headline", "intro"] : type === "hero" && variant === "agent" ? ["headline", "intro"] : type === "listings" && variant === "homes" ? ["title", "intro", "buttonLabel"] : type === "listings" && variant === "movein" ? ["title", "intro"] : type === "booking" && variant === "viewing" ? ["title", "intro", "buttonLabel", "times", "thanks", "note"] : type === "services" && variant === "areas" ? ["title", "intro"] : type === "about" && variant === "agent" ? ["title", "text", "quote", "quoteBy"] : type === "cta" && variant === "landlord" ? ["title", "text"] : [];
  return Object.fromEntries(keys.map((k) => [k, ""]));
}

const LENS_FONTS = [
  { key: "jakarta", label: "Plus Jakarta Sans" },
  { key: "playfair", label: "Playfair Display" },
  { key: "cormorant", label: "Cormorant Garamond" },
  { key: "grotesk", label: "Space Grotesk" },
];

/** Everything about the chosen section, grouped: its words, photos, rows, and how it looks and moves. */
export function SectionEditor({ section, template, siteId, busy, pages, home, menuCustom, onMenu, onChange, onUnlink, onRemove, onClose }: { section: SiteSection; template: string; siteId?: string; busy: boolean; pages?: { slug: string; title: string }[]; home?: boolean; /** The owner has made their own menu. */ menuCustom?: boolean; /** Opens the Menu settings. */ onMenu?: () => void; onChange: (input: Change) => Promise<void>; onUnlink: () => void; onRemove: () => void; onClose: () => void }) {
  const variants = variantsFor(section.type, template);
  const tiedSale = section.type === "sale" && Object.prototype.hasOwnProperty.call(section.content, "filter");
  const buttons = buttonsFor(section.type, section.variant, template, home, menuCustom);
  const menuOwnsButton = !!menuCustom && home && section.type === "hero" && !!onMenu && buttonsFor(section.type, section.variant, template, true).some((b) => b.key === "headerLabel");
  const slots = tiedSale ? [] : photoSlotsFor(section.type, section.variant);
  const list = listFor(section.type, template, section.variant);
  const noun = list ? list.noun.charAt(0).toUpperCase() + list.noun.slice(1) + "s" : "";

  return (
    <Panel>
      <div className="flex items-center gap-3 border-b border-line bg-brand-50 px-4 py-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-brand-500 text-white"><Ico name={section.type} className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[12px] font-bold uppercase tracking-wide text-muted">Editing</p>
          <h2 className="m-0 truncate text-[17px] font-extrabold">{sectionName(section, sectionLabel(section.type))}</h2>
        </div>
        <button type="button" onClick={onClose} className="shrink-0 rounded-[8px] border border-line-strong px-3 py-1.5 text-[13px] font-semibold hover:border-ink/40">
          Done
        </button>
      </div>

      {section.sharedWith && section.sharedWith.length > 0 && (
        <div className="mx-4 mt-3 rounded-[10px] border border-line-strong bg-sand px-3 py-2.5 text-[13px]">
          <p className="m-0 font-semibold">Shared with {joinNames(section.sharedWith)}</p>
          <p className="m-0 mt-0.5 text-muted">Change it here and it changes there too, so you only write it once.</p>
          <button type="button" disabled={busy} onClick={onUnlink} className="mt-1.5 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold underline underline-offset-2 disabled:opacity-50">
            Make this one different
          </button>
        </div>
      )}

      <Group title="Words" icon="text" defaultOpen>
        <TextFields content={{ ...borrowedBoxes(template, section.type, section.variant), ...homeBoxes(section.type, section.variant), ...(section.type === "services" && section.variant === "offer" ? { title: "", intro: "", ...section.content } : section.type === "map" && section.variant !== "default" ? { ...section.content, landmark: section.content.landmark ?? "" } : section.type === "logos" && (section.variant === "moving" || section.variant === "beside") ? { title: "", ...section.content, intro: section.content.intro ?? "" } : section.type === "text" && section.variant === "columns" ? { title: "", ...section.content } : section.type === "stats" && (section.variant === "beside" || section.variant === "band") ? { title: "", intro: "", ...section.content } : section.type === "pricing" && section.variant === "photo" ? { ...section.content, buttonLabel: section.content.buttonLabel ?? "" } : section.content) }} busy={busy} hide={[...(section.type === "hero" && (template === "lens" || template === "dwell") ? ["font"] : []), ...(section.type === "rsvp" && (section.variant === "big" || section.variant === "countdown") ? ["title", "intro"] : []), ...(tiedSale ? ["text"] : []), ...(isPrayer(template, section) ? ["services"] : []), ...buttons.map((b) => b.key), ...(menuOwnsButton ? ["headerLabel", "headerLink", "headerIcon", "headerStyle"] : [])]} onSave={(content) => onChange({ content })} />
      </Group>
      {(template === "lens" || template === "dwell") && home && section.type === "hero" && (
        <Group title="Font for the whole website" icon="text" defaultOpen>
          <div className="flex flex-wrap gap-1.5">
            {LENS_FONTS.map((f) => {
              const on = (section.content.font ?? "jakarta") === f.key;
              return (
                <button key={f.key} type="button" disabled={busy} aria-pressed={on} onClick={() => void onChange({ content: { ...section.content, font: f.key } })} className={`cursor-pointer rounded-[8px] border px-3 py-1.5 text-[13px] font-semibold disabled:opacity-50 ${on ? "border-ink bg-ink text-white" : "border-line-strong bg-transparent hover:border-ink/40"}`}>
                  {f.label}
                </button>
              );
            })}
          </div>
        </Group>
      )}
      {hasWidthChoice(section.type, section.variant, template) && (
        <Group title="Width" icon="hero" defaultOpen>
          <HeroWidth hero={section.type === "hero" && template !== "shelf" && !(template === "orbit" && section.variant === "slides")} content={section.content} busy={busy} onSave={(content) => onChange({ content })} />
        </Group>
      )}
      {menuOwnsButton && (
        <div className="mx-4 mt-3 rounded-[10px] border border-line-strong bg-sand px-3 py-2.5 text-[13px]">
          <p className="m-0 font-semibold">The button at the top of every page</p>
          <p className="m-0 mt-0.5 text-muted">You made your own menu, so its buttons are the ones visitors see at the top. Change them there.</p>
          <button type="button" onClick={onMenu} className="mt-1.5 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold underline underline-offset-2">Open my menu</button>
        </div>
      )}
      {buttons.length > 0 && (
        <Group title={buttons.length > 1 ? "Buttons" : "Button"} icon="hero" defaultOpen>
          <ButtonEditor specs={buttons} content={section.content} busy={busy} pages={pages ?? []} onSave={(content) => onChange({ content })} />
        </Group>
      )}
      {section.type === "sale" && (
        <Group title="Which product" icon="products" defaultOpen>
          <SaleProductPicker content={section.content} busy={busy} onSave={(content) => onChange({ content })} />
        </Group>
      )}
      {section.type === "products" && (
        <Group title="Which products" icon="products" defaultOpen>
          <ProductPicker content={section.content} busy={busy} onSave={(content) => onChange({ content })} />
          <HowMany content={section.content} busy={busy} onSave={(content) => onChange({ content })} />
        </Group>
      )}
      {(section.type === "rsvp" || section.type === "form") && (
        <Group title={section.type === "form" ? "Which form" : "Which events"} icon={section.type} defaultOpen>
          <SignupPicker form={section.type === "form"} variant={section.variant} content={section.content} busy={busy} onSave={(content) => onChange({ content })} />
        </Group>
      )}
      {section.type === "albums" && siteId && (
        <Group title="Which albums" icon="gallery" defaultOpen>
          <AlbumPicker siteId={siteId} busy={busy} />
        </Group>
      )}
      {slots.length > 0 && (
        <Group title="Photos" icon="hero" defaultOpen>
          <PhotoSlots slots={slots} content={section.content} busy={busy} onSave={(content) => onChange({ content })} />
        </Group>
      )}
      {list && (
        <Group title={noun} icon="steps" defaultOpen>
          <ListEditor kind={list} content={section.content} busy={busy} pages={pages} onSave={(content) => onChange({ content })} />
        </Group>
      )}
      {(list?.fields.some((f) => f.icon && f.key === "icon") || section.type === "reviews") && (
        <Group title={section.type === "reviews" ? "Star colour" : "Icon colour"} icon="sparkle">
          <IconColor content={section.content} busy={busy} onSave={(content) => onChange({ content })} />
        </Group>
      )}
      <Group title="Style and movement" icon="sparkle">
        {variants.length > 1 && (
          <label className="block">
            <span className="text-[13px] font-semibold">Style</span>
            <select className={cn(fieldClass, "mt-1")} value={section.variant} disabled={busy} onChange={(e) => void onChange({ variant: e.target.value })}>
              {variants.map((v) => (
                <option key={v.key} value={v.key}>{v.label}</option>
              ))}
            </select>
          </label>
        )}
        {template === "shelf" && section.type === "books" && section.variant === "grid" && (
          <div className={cn(variants.length > 1 && "mt-4", "mb-4")}>
            <label className="block">
              <span className="text-[13px] font-semibold">Book page style</span>
              <span className="block text-[13px] text-muted">Each book opens on its own page that can be shared.</span>
              <select className={cn(fieldClass, "mt-1")} value={BOOK_PAGE_STYLES.some((s) => s.key === section.content.pageStyle) ? String(section.content.pageStyle) : "side"} disabled={busy} onChange={(e) => void onChange({ content: { ...section.content, pageStyle: e.target.value } })}>
                {BOOK_PAGE_STYLES.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </label>
            <fieldset className="mt-3">
              <legend className="text-[13px] font-semibold">Parts of the book page</legend>
              <div className="mt-1.5 space-y-1.5">
                {BOOK_PAGE_PARTS.map((part) => {
                  const on = section.settings[part.key] !== false;
                  return (
                    <label key={part.key} className="flex items-start gap-2.5 text-[13px]">
                      <input type="checkbox" className="mt-0.5 size-4" checked={on} disabled={busy} onChange={() => void onChange({ settings: { [part.key]: !on } })} />
                      <span>
                        <span className="font-semibold">{part.label}</span>
                        <span className="block text-muted">{part.hint}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
        )}
        <fieldset className={cn(variants.length > 1 && "mt-4")}>
          <legend className="text-[13px] font-semibold">Moving parts</legend>
          <div className="mt-1.5 space-y-1.5">
            {MOVING_PARTS.filter((part) => !part.when || part.when(section.type, section.variant, template)).map((part) => {
              const on = section.settings[part.key] !== false;
              return (
                <label key={part.key} className="flex items-start gap-2.5 text-[13px]">
                  <input type="checkbox" className="mt-0.5 size-4" checked={on} disabled={busy} onChange={() => void onChange({ settings: { [part.key]: !on } })} />
                  <span>
                    <span className="font-semibold">{part.label}</span>
                    <span className="block text-muted">{part.hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </Group>
      <div className="px-4 py-3.5">
        <button type="button" onClick={onRemove} disabled={busy} className="text-[13px] font-semibold text-red-600 hover:underline">
          Remove this section
        </button>
      </div>
    </Panel>
  );
}

/** The pictures a section shows: add, replace or remove them. */
function PhotoSlots({ slots, content, busy, onSave }: { slots: PhotoSlot[]; content: Record<string, unknown>; busy: boolean; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const [sending, setSending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [stock, setStock] = useState<PhotoSlot | null>(null);

  async function addFromStock(slot: PhotoSlot, url: string) {
    const current = slot.many && Array.isArray(content[slot.key]) ? (content[slot.key] as string[]) : [];
    await onSave({ ...content, [slot.key]: slot.many ? [...current, url].slice(0, MAX_SECTION_PHOTOS) : url });
  }

  async function add(slot: PhotoSlot, files: FileList | null) {
    if (!files || files.length === 0) return;
    const current = slot.many && Array.isArray(content[slot.key]) ? (content[slot.key] as string[]) : [];
    const room = slot.many ? MAX_SECTION_PHOTOS - current.length : 1;
    const chosen = Array.from(files).slice(0, Math.max(room, 0));
    setError("");
    setSending(slot.key);
    try {
      const urls: string[] = [];
      for (const file of chosen) urls.push(await uploadSitePhoto(file));
      await onSave({ ...content, [slot.key]: slot.many ? [...current, ...urls] : urls[0] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "The photo could not be saved.");
    } finally {
      setSending(null);
    }
  }

  return (
    <div className="space-y-3">
      {slots.map((slot) => {
        const raw = content[slot.key];
        const photos = slot.many ? (Array.isArray(raw) ? (raw as string[]) : []) : typeof raw === "string" && raw ? [raw] : [];
        const full = slot.many && photos.length >= MAX_SECTION_PHOTOS;
        return (
          <div key={slot.key}>
            <span className="text-[12px] text-muted">{slot.label}</span>
            <ul className="m-0 mt-1 flex list-none flex-wrap gap-2 p-0">
              {photos.map((url, i) => (
                <li key={`${url}-${i}`} className="relative size-16 overflow-hidden rounded-[10px] border border-line-strong">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="size-full object-cover" />
                  {slot.main && photos.length > 1 && (i === 0 ? (
                    <span className="absolute inset-x-0 bottom-0 bg-black/70 py-0.5 text-center text-[10px] font-bold text-white">Main</span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || sending !== null}
                      onClick={() => void onSave({ ...content, [slot.key]: [url, ...photos.filter((_, n) => n !== i)] })}
                      className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[10px] font-semibold text-white hover:bg-black/80"
                    >
                      Make main
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={busy || sending !== null}
                    aria-label="Remove this photo"
                    onClick={() => void onSave({ ...content, [slot.key]: slot.many ? photos.filter((_, n) => n !== i) : "" })}
                    className="absolute right-0.5 top-0.5 flex size-5 items-center justify-center rounded-full bg-black/70 text-[12px] leading-none text-white"
                  >
                    ×
                  </button>
                </li>
              ))}
              {!full && (
                <li>
                  <label className={cn("relative flex size-16 cursor-pointer overflow-hidden items-center justify-center rounded-[10px] border border-dashed border-line-strong text-center text-[12px] font-semibold text-muted hover:text-ink", (busy || sending !== null) && "pointer-events-none opacity-50")}>
                    {sending === slot.key ? "Saving…" : slot.many || photos.length === 0 ? "+ Add" : "Change"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" multiple={slot.many} className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default" disabled={busy || sending !== null} onChange={(e) => { void add(slot, e.target.files); e.target.value = ""; }} />
                  </label>
                </li>
              )}
              {!full && (
                <li>
                  <button type="button" disabled={busy || sending !== null} onClick={() => setStock(slot)} className="flex size-16 cursor-pointer items-center justify-center rounded-[10px] border border-dashed border-line-strong text-center text-[11px] font-semibold leading-tight text-muted hover:text-ink">
                    Free photos
                  </button>
                </li>
              )}
            </ul>
          </div>
        );
      })}
      {stock && <StockPhotoPicker onPicked={(url) => addFromStock(stock, url)} onClose={() => setStock(null)} />}
      {error && <p role="alert" className="m-0 text-[13px] text-red-600">{error}</p>}
    </div>
  );
}

/** Every plain piece of text in a section (headline, intro, button label…) as a box to type in. */
function TextFields({ content, busy, hide = [], onSave }: { content: Record<string, unknown>; busy: boolean; hide?: string[]; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const keys = Object.keys(content).filter((k) => (typeof content[k] === "string" || content[k] === null) && k !== "photo" && k !== "width" && k !== "iconColor" && !/^(primary|secondary|button|header|seeAll)(Link|Icon|Style)$/.test(k) && !hide.includes(k));
  const [draft, setDraft] = useState<Record<string, string>>({});
  if (keys.length === 0) return <p className="m-0 text-[13px] text-muted">This section has no words to change.</p>;

  return (
    <div className="space-y-2.5">
      {keys.map((key) => {
        const value = draft[key] ?? ((content[key] as string | null) ?? "");
        const long = value.length > 70 || value.includes("\n");
        const label = key === "landmark" ? "A landmark to look for (optional), like Opposite the post office" : key === "hideAt" ? "Take it down after (optional)" : key === "noneWords" ? "What to say when nothing is open (optional)" : key === "endsAt" ? "Date and time to count down to" : key === "doneWords" ? "What to say when the time is up (optional)" : key === "updated" ? "Last changed on (optional), like 26 December 2026" : key === "times" ? "Viewing times, separated by commas" : key === "quote" ? "A client’s own words (optional)" : key === "quoteBy" ? "Who said it (optional)" : key.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ");
        const commit = () => {
          if (draft[key] !== undefined && draft[key] !== content[key]) void onSave({ ...content, [key]: draft[key] });
        };
        return (
          <label key={key} className="block">
            <span className={cn("text-[12px] text-muted", key !== "landmark" && key !== "hideAt" && key !== "noneWords" && key !== "endsAt" && key !== "doneWords" && key !== "updated" && key !== "times" && key !== "quote" && key !== "quoteBy" && "capitalize")}>{label}</span>
            {key.endsWith("At") ? (
              <input type="datetime-local" className={cn(fieldClass, "mt-0.5")} value={value} disabled={busy} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} onBlur={commit} />
            ) : long ? (
              <textarea data-field={key} className={cn(fieldClass, "mt-0.5 h-24 py-2")} value={value} disabled={busy} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} onBlur={commit} />
            ) : (
              <input data-field={key} className={cn(fieldClass, "mt-0.5")} value={value} disabled={busy} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} onBlur={commit} />
            )}
          </label>
        );
      })}
    </div>
  );
}

const COUNTS = [4, 6, 8, 12, 16, 24, 36, 48, 60];

/** How many products the section shows. The rest load with "Show more", or sit behind the button the owner adds. */
function HowMany({ content, busy, onSave }: { content: Record<string, unknown>; busy: boolean; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const now = Number(content.count) || 0;
  const options = now && !COUNTS.includes(now) ? [...COUNTS, now].sort((a, b) => a - b) : COUNTS;
  return (
    <label className="mt-3 block">
      <span className="text-[13px] font-semibold">How many to show</span>
      <select className={cn(fieldClass, "mt-1")} value={now || ""} disabled={busy} onChange={(e) => void onSave({ ...content, count: Number(e.target.value) })}>
        {!now && <option value="">Usual for this design</option>}
        {options.map((n) => <option key={n} value={n}>{n} products</option>)}
      </select>
      <span className="mt-1 block text-[12px] text-muted">Some designs show up to 24 at most.</span>
    </label>
  );
}

/** Whether the photo runs from one edge of the screen to the other, or sits in a box. The words stay in the page column either way. */
function HeroWidth({ hero, content, busy, onSave }: { hero: boolean; content: Record<string, unknown>; busy: boolean; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const boxed = hero ? content.width === "boxed" : content.width !== "edge";
  const choose = (next: "edge" | "boxed") => {
    const copy: Record<string, unknown> = { ...content };
    if (hero) {
      if (next === "boxed") copy.width = "boxed";
      else delete copy.width;
    } else if (next === "edge") copy.width = "edge";
    else delete copy.width;
    return onSave(copy);
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      {[{ key: "edge", label: "Edge to edge" }, { key: "boxed", label: "In a box" }].map((o) => (
        <button key={o.key} type="button" disabled={busy} aria-pressed={(o.key === "boxed") === boxed} onClick={() => void choose(o.key as "edge" | "boxed")} className={cn("h-9 cursor-pointer rounded-full border px-3.5 text-[13px] font-semibold text-ink", (o.key === "boxed") === boxed ? "border-brand-500 bg-brand-500/10" : "border-line-strong bg-card hover:border-ink/40")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
