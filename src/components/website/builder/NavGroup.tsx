"use client";

import { useEffect, useRef, useState } from "react";
import type { NavChild, NavItem } from "@/lib/server/sites";
import type { MySite, saveSite } from "@/lib/site-builder";
import { STORE_DESIGNS } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { IconPicker } from "../ListEditor";
import { LinkChooser, type PageChoice } from "../LinkChooser";
import { fieldClass, smallButton } from "./Group";

type Save = Parameters<typeof saveSite>[0];
type Row = NavItem | NavChild;

const newId = () => Math.random().toString(36).slice(2, 10);
const str = (v: unknown) => (typeof v === "string" ? v : "");

/** The button each church design has at the top, so a menu made for the owner starts with what they see today. */
const HEADER_BUTTON: Record<string, [string, string, string]> = {
  hearth: ["Give", "give", "#give"],
  cornerstone: ["Give", "give", "#give"],
  lumen: ["Visit", "visit", "#visit"],
  beacon: ["Watch", "messages", "#watch"],
  shelf: ["Books", "books", "#books"],
};

/** The designs with drop-downs and a choice of how the bar looks. The others keep their own bar and take everything else. */
export const NAV_DESIGNS = Object.keys(HEADER_BUTTON);

/** Designs that take drop-downs and a choice of menu style: the church designs and the shops. */
const STYLED = [...NAV_DESIGNS, ...STORE_DESIGNS, "orbit"];

/** The button at the top of each of the other designs: its usual words, and where it usually goes (shop, chat, or a page of that name). */
const OTHER_BUTTON: Record<string, [string, string]> = {
  orbit: ["Contact us", "contact"],
  aura: ["Get a free quote", "quote"], bakery: ["Order now", "shop"], fashion: ["Chat on Rezlify", "chat"], feast: ["Reserve a table", "book"],
  glow: ["Shop now", "shop"], home: ["Chat on Rezlify", "chat"], hush: ["Order now", "shop"], lens: ["Book a date", "book"], dwell: ["Call us", "about"],
  mall: ["Chat on Rezlify", "chat"], market: ["Shop now", "shop"], muse: ["Book now", "book"], salon: ["Book now", "book"],
  studio: ["Book now", "book"], swift: ["Order now", "shop"], tech: ["Chat on Rezlify", "chat"], volt: ["Get a quote", "quote"],
};

/** The menu the website has now, written out as items, so the owner changes it instead of starting empty. */
function seed(site: MySite): NavItem[] {
  const inMenu = site.pages.filter((p) => p.showInMenu);
  const keys = new Set(inMenu.map((p) => p.key));
  const parentOf = (p: (typeof inMenu)[number]) => (p.menuParent && keys.has(p.menuParent) && p.menuParent !== p.key && !inMenu.find((x) => x.key === p.menuParent)?.menuParent ? p.menuParent : null);

  const items: NavItem[] = inMenu
    .filter((p) => !parentOf(p))
    .map((p) => {
      const kids = inMenu.filter((k) => parentOf(k) === p.key).map((k): NavChild => ({ id: newId(), kind: "page", page: k.key }));
      return { id: newId(), kind: "page", page: p.key, ...(kids.length ? { children: kids } : {}) };
    });

  const other = OTHER_BUTTON[site.templateKey];
  if (other) {
    const c = site.pages.find((p) => p.key === "home")?.sections.find((s) => s.type === "hero")?.content ?? {};
    const target = site.pages.find((p) => p.key === other[1]);
    const link = str(c.headerLink).trim() || (other[1] === "shop" ? "rezlify:shop" : target ? `/${target.slug}` : "rezlify:chat");
    items.push({ id: newId(), kind: "button", label: str(c.headerLabel).trim() || other[0], link, style: c.headerStyle === "outline" ? "outline" : "filled" });
  }
  const usual = HEADER_BUTTON[site.templateKey];
  if (usual) {
    const c = site.pages.find((p) => p.key === "home")?.sections.find((s) => s.type === "hero")?.content ?? {};
    const target = site.pages.find((p) => p.key === usual[1]);
    items.push({ id: newId(), kind: "button", label: str(c.headerLabel).trim() || usual[0], link: str(c.headerLink).trim() || (target ? `/${target.slug}` : usual[2]), style: c.headerStyle === "outline" ? "outline" : "filled" });
  }
  return items;
}

function problem(items: NavItem[]): string | null {
  const check = (r: Row, heading: boolean): string | null => {
    if (r.kind === "page") return r.page ? null : "Choose a page for each page in the menu.";
    if (!r.label?.trim()) return "Give each link and button some words.";
    if (!r.link && !heading) return `Choose where “${r.label.trim()}” goes.`;
    return null;
  };
  for (const it of items) {
    const own = check(it, it.kind === "link" && (it.children?.length ?? 0) > 0);
    if (own) return own;
    for (const c of it.children ?? []) {
      const inner = check(c, false);
      if (inner) return inner;
    }
  }
  return null;
}

function moved<T>(list: T[], from: number, by: -1 | 1): T[] {
  const to = from + by;
  if (to < 0 || to >= list.length) return list;
  const next = list.slice();
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

function reordered<T>(list: T[], from: number, to: number): T[] {
  if (from === to || to < 0 || to >= list.length) return list;
  const next = list.slice();
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

/**
 * Lets a row be picked up by its grip and dropped somewhere else in its list. It uses pointer events, so it works with a finger as well
 * as a mouse, and moves only the row being dragged (a transform), so nothing else reflows while it moves.
 */
function startDrag(e: React.PointerEvent<HTMLElement>, index: number, onReorder: (to: number) => void) {
  const row = e.currentTarget.closest("[data-row]") as HTMLElement | null;
  const rows = row?.parentElement ? (Array.from(row.parentElement.children).filter((c) => c instanceof HTMLElement && c.hasAttribute("data-row")) as HTMLElement[]) : [];
  if (!row || rows.length < 2 || e.button > 0) return;
  e.preventDefault();
  const handle = e.currentTarget;
  handle.setPointerCapture(e.pointerId);
  const boxes = rows.map((r) => r.getBoundingClientRect());
  const startY = e.clientY;
  let to = index;
  row.style.position = "relative";
  row.style.zIndex = "5";
  row.style.boxShadow = "0 8px 24px rgba(0,0,0,.18)";
  row.style.transition = "none";
  const move = (ev: PointerEvent) => {
    const dy = Math.max(boxes[0].top - boxes[index].top, Math.min(boxes[boxes.length - 1].bottom - boxes[index].bottom, ev.clientY - startY));
    row.style.transform = `translateY(${dy}px)`;
    // The edge leading the way (top going up, bottom going down) decides which row it has passed.
    const up = boxes[index].top + dy;
    const down = boxes[index].bottom + dy;
    let t = index;
    boxes.forEach((b, i) => { const mid = b.top + b.height / 2; if (i < index && up < mid) t = Math.min(t, i); if (i > index && down > mid) t = Math.max(t, i); });
    to = t;
    rows.forEach((r, i) => { r.style.outline = i === to && i !== index ? "2px solid var(--brand-500, #2563eb)" : ""; });
  };
  const end = () => {
    handle.removeEventListener("pointermove", move);
    handle.removeEventListener("pointerup", end);
    handle.removeEventListener("pointercancel", end);
    rows.forEach((r) => { r.style.outline = ""; });
    row.style.transform = ""; row.style.position = ""; row.style.zIndex = ""; row.style.boxShadow = ""; row.style.transition = "";
    if (to !== index) onReorder(to);
  };
  handle.addEventListener("pointermove", move);
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", end);
}

const Grip = () => (
  <svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true" fill="currentColor"><circle cx="3.5" cy="3" r="1.4" /><circle cx="8.5" cy="3" r="1.4" /><circle cx="3.5" cy="8" r="1.4" /><circle cx="8.5" cy="8" r="1.4" /><circle cx="3.5" cy="13" r="1.4" /><circle cx="8.5" cy="13" r="1.4" /></svg>
);

const Arrow = ({ up }: { up: boolean }) => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d={up ? "M2.5 7.5 6 4l3.5 3.5" : "M2.5 4.5 6 8l3.5-3.5"} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

const chip = (on: boolean) => cn("h-9 cursor-pointer rounded-full border px-3.5 text-[13px] font-semibold text-ink disabled:opacity-40", on ? "border-brand-500 bg-brand-500/10" : "border-line-strong bg-card hover:border-ink/40");

/** One entry of the menu: its words, where it goes, and for a link or page the pages under it. */
function Entry({ row, pages, choices, busy, open, setOpen, first, last, onChange, onMove, onReorder, index, onRemove, child, icons, drops }: {
  row: Row;
  pages: MySite["pages"];
  choices: PageChoice[];
  busy: boolean;
  open: string[];
  setOpen: (ids: string[]) => void;
  first: boolean;
  last: boolean;
  onChange: (next: Row) => void;
  onMove: (by: -1 | 1) => void;
  /** Drops this row at a new place in its list. */
  onReorder: (to: number) => void;
  index: number;
  onRemove: () => void;
  child?: boolean;
  /** Whether to ask for an icon: only the phone's bottom bar shows them. */
  icons?: boolean;
  /** Whether this design shows drop-downs. */
  drops?: boolean;
}) {
  const page = row.kind === "page" ? pages.find((p) => p.key === row.page) : undefined;
  const kids = (row as NavItem).children ?? [];
  const label = row.label?.trim() || page?.title || "Untitled";
  const kind = row.kind === "page" ? "Page" : row.kind === "button" ? "Button" : kids.length > 0 && !row.link ? "Heading" : "Link";
  const isOpen = open.includes(row.id);
  const setKids = (next: NavChild[]) => onChange({ ...(row as NavItem), children: next.length ? next : undefined });

  return (
    <div data-row className={cn("rounded-[12px] border bg-paper", isOpen ? "border-ink/30" : "border-line")}>
      <div className="flex items-center gap-1 p-1.5">
        <button type="button" className="flex h-10 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-muted hover:text-ink active:cursor-grabbing disabled:opacity-25" disabled={busy} onPointerDown={(e) => startDrag(e, index, onReorder)} aria-label={`Drag ${label} to move it`} title="Drag to move"><Grip /></button>
        <div className="flex shrink-0 flex-col">
          <button type="button" className="flex h-5 w-7 items-center justify-center text-muted hover:text-ink disabled:opacity-25" disabled={busy || first} onClick={() => onMove(-1)} aria-label={`Move ${label} up`}><Arrow up /></button>
          <button type="button" className="flex h-5 w-7 items-center justify-center text-muted hover:text-ink disabled:opacity-25" disabled={busy || last} onClick={() => onMove(1)} aria-label={`Move ${label} down`}><Arrow up={false} /></button>
        </div>
        <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-[8px] px-1.5 py-1 text-left" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? open.filter((x) => x !== row.id) : [...open, row.id])}>
          <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-ink">{label}</span>
          {kids.length > 0 && <span className="shrink-0 text-[12px] text-muted">{kids.length} under it</span>}
          <span className="shrink-0 rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold text-muted">{kind}</span>
        </button>
        <button type="button" className={smallButton} disabled={busy} onClick={onRemove} aria-label={`Remove ${label}`}>Remove</button>
      </div>

      {isOpen && (
        <div className="space-y-2.5 border-t border-line p-2.5">
          <label className="block">
            <span className="text-[12px] text-muted">Words in the menu</span>
            <input className={cn(fieldClass, "mt-0.5")} value={row.label ?? ""} placeholder={page?.title ?? "What visitors read"} maxLength={40} disabled={busy} onChange={(e) => onChange({ ...row, label: e.target.value })} />
          </label>

          {row.kind === "page" ? (
            <label className="block">
              <span className="text-[12px] text-muted">Which page</span>
              <select className={cn(fieldClass, "mt-0.5")} value={row.page ?? ""} disabled={busy} onChange={(e) => onChange({ ...row, page: e.target.value })}>
                {!row.page && <option value="">Choose a page</option>}
                {pages.map((p) => <option key={p.key} value={p.key}>{p.title}</option>)}
              </select>
            </label>
          ) : (
            <LinkChooser key={`${row.id}-${kids.length > 0}`} label={kids.length > 0 ? "Where the heading goes" : "Where it goes"} value={row.link ?? ""} busy={busy} pages={choices} usual={kids.length > 0 ? "its first page below" : undefined} onPick={(v) => onChange({ ...row, link: v || undefined })} />
          )}

          {icons && !child && row.kind !== "button" && <IconPicker label="Icon in the bottom bar" value={str((row as NavItem).icon)} busy={busy} onPick={(v) => onChange({ ...(row as NavItem), icon: v || undefined })} />}

          {row.kind === "button" && (
            <div>
              <span className="text-[12px] text-muted">Look</span>
              <div className="mt-1 flex gap-1.5">
                {([["filled", "Filled"], ["outline", "Outlined"]] as const).map(([key, name]) => (
                  <button key={key} type="button" disabled={busy} aria-pressed={(row.style ?? "filled") === key} className={chip((row.style ?? "filled") === key)} onClick={() => onChange({ ...row, style: key })}>{name}</button>
                ))}
              </div>
            </div>
          )}

          {drops && !child && row.kind !== "button" && (
            <div className="space-y-2 rounded-[10px] border border-dashed border-line-strong p-2">
              <p className="m-0 text-[12px] font-semibold text-muted">Drop-down under “{label}”</p>
              {kids.length === 0 && <p className="m-0 text-[13px] text-muted">Nothing under it. Add pages or links and visitors see them when they open it.</p>}
              {kids.map((c, i) => (
                <Entry key={c.id} child drops={false} row={c} pages={pages} choices={choices} busy={busy} open={open} setOpen={setOpen} first={i === 0} last={i === kids.length - 1} index={i} onReorder={(to) => setKids(reordered(kids, i, to))} onChange={(next) => setKids(kids.map((k) => (k.id === c.id ? (next as NavChild) : k)))} onMove={(by) => setKids(moved(kids, i, by))} onRemove={() => setKids(kids.filter((k) => k.id !== c.id))} />
              ))}
              {kids.length < 8 && (
                <div className="flex flex-wrap gap-1.5">
                  <select className={cn(fieldClass, "!h-9 !w-auto")} value="" disabled={busy} aria-label="Add a page under it" onChange={(e) => e.target.value && setKids([...kids, { id: newId(), kind: "page", page: e.target.value }])}>
                    <option value="">Add a page…</option>
                    {pages.map((p) => <option key={p.key} value={p.key}>{p.title}</option>)}
                  </select>
                  <button type="button" disabled={busy} className={smallButton} onClick={() => { const id = newId(); setKids([...kids, { id, kind: "link", label: "" }]); setOpen([...open, id]); }}>Add a link</button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** The website's menu: the pages and links in the order the owner wants, their own words, drop-downs and buttons. */
function MenuItems({ site, busy, onSave }: { site: MySite; busy: boolean; onSave: (input: Save) => Promise<void> }) {
  const saved = site.nav?.items ?? null;
  const [items, setItems] = useState<NavItem[] | null>(saved);
  const [open, setOpen] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const savedText = JSON.stringify(saved);

  // What the server kept, once a save comes back.
  useEffect(() => { setItems(saved); setError(null); }, [savedText]); // eslint-disable-line react-hooks/exhaustive-deps

  const choices: PageChoice[] = site.pages.map((p) => ({ slug: p.slug, title: p.title }));
  const dirty = JSON.stringify(items) !== savedText;
  const keep = { ...site.nav };
  delete keep.items;
  const buttons = (items ?? []).filter((i) => i.kind === "button").length;
  const used = new Set((items ?? []).flatMap((i) => [i, ...(i.children ?? [])]).filter((i) => i.kind === "page").map((i) => i.page));
  const unused = site.pages.filter((p) => !used.has(p.key));

  if (items === null) {
    return (
      <div className="space-y-3">
        <p className="m-0 text-[13px] text-muted">Your menu is made from your pages, and the button at the top comes from your home page. Customise it to put things in your own order, rename them, add links to other places, make drop-downs and choose your buttons.</p>
        <button type="button" disabled={busy} onClick={() => { const next = seed(site); setItems(next); setOpen([]); }} className="inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">Customise my menu</button>
      </div>
    );
  }

  const set = (next: NavItem[]) => { setItems(next); setError(null); };
  const add = (item: NavItem) => { set([...items, item]); setOpen([...open, item.id]); };
  const top = items.filter((i) => i.kind !== "button");
  const bar = items.filter((i) => i.kind === "button");
  const ordered = [...top, ...bar];

  // Buttons always sit after the links, so the lists are moved within their own kind.
  const change = (next: Row) => set(items.map((i) => (i.id === next.id ? (next as NavItem) : i)));
  const swap = (list: NavItem[], index: number, by: -1 | 1) => set([...(list === top ? moved(top, index, by) : top), ...(list === bar ? moved(bar, index, by) : bar)]);
  const reorderIn = (list: NavItem[], from: number, to: number) => set([...(list === top ? reordered(top, from, to) : top), ...(list === bar ? reordered(bar, from, to) : bar)]);
  const drop = (id: string) => set(items.filter((i) => i.id !== id));

  const renderList = (list: NavItem[]) => list.map((it, i) => (
    <Entry key={it.id} drops={STYLED.includes(site.templateKey)} icons={site.nav?.mobile === "bottom"} row={it} pages={site.pages} choices={choices} busy={busy} open={open} setOpen={setOpen} first={i === 0} last={i === list.length - 1} index={i} onReorder={(to) => reorderIn(list, i, to)} onChange={change} onMove={(by) => swap(list, i, by)} onRemove={() => drop(it.id)} />
  ));

  return (
    <div className="space-y-3.5">
      <div className="space-y-2">
        <p className="m-0 text-[12px] font-bold uppercase tracking-wide text-muted">Button on the right</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show the button on the right">
          <button type="button" disabled={busy} aria-pressed={bar.length > 0} className={chip(bar.length > 0)} onClick={() => { if (bar.length === 0) add(seed(site).find((i) => i.kind === "button") ?? { id: newId(), kind: "button", label: "", style: "filled" }); }}>Show</button>
          <button type="button" disabled={busy} aria-pressed={bar.length === 0} className={chip(bar.length === 0)} onClick={() => set(items.filter((i) => i.kind !== "button"))}>Hide</button>
        </div>
        {bar.length === 0 ? <p className="m-0 text-[13px] text-muted">No button. Visitors see only the links.</p> : <p className="m-0 text-[12px] text-muted">Tap the button below to change its words and what it does: open a page, the shop, WhatsApp, a call, an email or a web address.</p>}
        {renderList(bar)}
      </div>

      <div className="space-y-2">
        <p className="m-0 text-[12px] font-bold uppercase tracking-wide text-muted">Links</p>
        {top.length === 0 && <p className="m-0 text-[13px] text-muted">No links yet. Add a page or a link below.</p>}
        {renderList(top)}
      </div>

      <div className="space-y-2">
        <p className="m-0 text-[12px] font-bold uppercase tracking-wide text-muted">Add</p>
        <div className="flex flex-wrap gap-1.5">
          {unused.map((p) => <button key={p.key} type="button" disabled={busy || top.length >= 10} className={chip(false)} onClick={() => add({ id: newId(), kind: "page", page: p.key })}>+ {p.title}</button>)}
          <button type="button" disabled={busy || top.length >= 10} className={chip(false)} onClick={() => add({ id: newId(), kind: "link", label: "" })}>+ A link to somewhere else</button>
          <button type="button" disabled={busy || buttons >= 2} className={chip(false)} onClick={() => add({ id: newId(), kind: "button", label: "", style: "filled" })}>+ A button</button>
        </div>
        {unused.length > 0 && <p className="m-0 text-[12px] text-muted">The pages shown here are not in your menu yet.</p>}
      </div>

      {error && <p role="alert" className="m-0 rounded-[10px] bg-red-50 px-3 py-2 text-[13px] font-semibold text-red-700">{error}</p>}

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <button
          type="button"
          data-save="dirty" disabled={busy || !dirty}
          className="inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50"
          onClick={() => {
            const found = problem(ordered);
            if (found) { setError(found); return; }
            const clean = ordered.map((i) => ({ ...i, label: i.label?.trim() || undefined, children: i.children?.map((c) => ({ ...c, label: c.label?.trim() || undefined })) }));
            void onSave({ nav: { ...keep, items: clean } });
          }}
        >Save menu</button>
        {dirty && <button type="button" disabled={busy} className={smallButton} onClick={() => { setItems(saved); setError(null); }}>Undo changes</button>}
        <button type="button" disabled={busy} className={cn(smallButton, "ml-auto")} onClick={() => (saved === null ? (setItems(null), undefined) : void onSave({ nav: Object.keys(keep).length > 0 ? keep : null }))}>Back to automatic</button>
      </div>
      {dirty && <p className="m-0 text-[12px] text-muted">You have changes that are not saved yet.</p>}
    </div>
  );
}

type Layout = NonNullable<NonNullable<MySite["nav"]>["layout"]>;

/** A tiny drawing of where the logo, links and button sit. */
function Sketch({ kind }: { kind: Layout }) {
  const line = (x: number, y: number, w: number) => <rect key={`${x}-${y}`} x={x} y={y} width={w} height="2.5" rx="1.25" fill="currentColor" opacity=".45" />;
  const logo = (x: number, y: number) => <rect x={x} y={y} width="12" height="5" rx="1.5" fill="currentColor" />;
  const btn = (x: number, y: number) => <rect x={x} y={y} width="11" height="5" rx="2" fill="currentColor" opacity=".85" />;
  return (
    <svg viewBox="0 0 72 30" width="72" height="30" aria-hidden="true" className="block">
      {kind === "classic" && <>{logo(4, 12)}{line(26, 13.5, 8)}{line(37, 13.5, 8)}{line(48, 13.5, 8)}{btn(58, 12)}</>}
      {kind === "centered" && <>{logo(30, 5)}{line(14, 19, 8)}{line(25, 19, 8)}{line(36, 19, 8)}{btn(47, 17.5)}</>}
      {kind === "split" && <>{line(6, 13.5, 9)}{line(18, 13.5, 9)}{logo(30, 12)}{line(46, 13.5, 8)}{btn(57, 12)}</>}
      {kind === "pill" && <><rect x="3" y="7" width="66" height="16" rx="8" fill="none" stroke="currentColor" opacity=".5" />{logo(9, 12.5)}{line(28, 14, 8)}{line(39, 14, 8)}{btn(54, 12.5)}</>}
      {kind === "floating" && <><rect x="2" y="2" width="68" height="26" rx="3" fill="currentColor" opacity=".18" />{logo(7, 7)}{line(28, 8.5, 8)}{line(39, 8.5, 8)}{btn(54, 7)}</>}
    </svg>
  );
}

const LAYOUTS: { key: Layout; name: string }[] = [
  { key: "classic", name: "Classic" },
  { key: "centered", name: "Centred logo" },
  { key: "split", name: "Split" },
  { key: "pill", name: "Pill" },
  { key: "floating", name: "Over the photo" },
];

/** Where the logo, links and buttons sit across the top. */
function LayoutPicker({ site, busy, onSave }: { site: MySite; busy: boolean; onSave: (input: Save) => Promise<void> }) {
  const current: Layout = site.nav?.layout ?? "classic";
  const hero = site.pages.find((p) => p.key === "home")?.sections[0];
  // The other two designs already put their menu over the top photo.
  const own = site.templateKey === "hearth" || site.templateKey === "lumen" || site.templateKey === "orbit";
  const canFloat = own && hero?.type === "hero" && ["over", "slides"].includes(hero.variant);
  const list = LAYOUTS.filter((l) => l.key !== "floating" || own);

  return (
    <div className="space-y-2">
      <p className="m-0 text-sm font-semibold">Menu style</p>
      <div className="grid grid-cols-2 gap-2">
        {list.map((l) => {
          const off = l.key === "floating" && !canFloat && current !== "floating";
          return (
            <button key={l.key} type="button" disabled={busy || off} aria-pressed={current === l.key} onClick={() => void onSave({ nav: { ...site.nav, layout: l.key } })} className={cn("flex cursor-pointer flex-col items-center gap-1.5 rounded-[12px] border px-2 py-2.5 text-ink disabled:cursor-not-allowed disabled:opacity-40", current === l.key ? "border-brand-500 bg-brand-500/10" : "border-line-strong bg-card hover:border-ink/40")}>
              <Sketch kind={l.key} />
              <span className="text-[13px] font-semibold">{l.name}</span>
            </button>
          );
        })}
      </div>
      {own && !canFloat && <p className="m-0 text-[12px] text-muted">“Over the photo” needs the top of your home page to be a photo with words on it (“Photo behind words” or “Sliding photos”).</p>}
    </div>
  );
}

type NavLook = NonNullable<MySite["nav"]>;
const HEX = /^#[0-9a-f]{6}$/i;

/** A colour to pick: an "Automatic" choice (the design's own or whichever reads best), a few ready colours, and any colour at all. */
function Colour({ label, value, swatches, onPick, busy, auto = true }: { label: string; value?: string; swatches: string[]; onPick: (v: string | undefined) => void; busy: boolean; auto?: boolean }) {
  const [draft, setDraft] = useState(value ?? swatches[0]);
  const touched = useRef(false);
  useEffect(() => { if (value) setDraft(value); }, [value]);
  // A colour picked from the colour wheel is saved a moment after it stops moving, not at every step.
  useEffect(() => {
    if (!touched.current) return;
    const t = setTimeout(() => { touched.current = false; if (HEX.test(draft) && draft.toLowerCase() !== value?.toLowerCase()) onPick(draft.toLowerCase()); }, 700);
    return () => clearTimeout(t);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps
  const on = value?.toLowerCase();
  return (
    <div className="space-y-1.5">
      <p className="m-0 text-[13px] text-muted">{label}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {auto && <button type="button" disabled={busy} aria-pressed={!value} className={chip(!value)} onClick={() => onPick(undefined)}>Automatic</button>}
        {swatches.map((c) => (
          <button key={c} type="button" disabled={busy} aria-label={`${label}: ${c}`} aria-pressed={on === c} onClick={() => onPick(c)} className={cn("size-8 cursor-pointer rounded-full border", on === c ? "border-ink ring-2 ring-ink/30" : "border-line-strong")} style={{ background: c }} />
        ))}
        <input type="color" aria-label={`${label}: any colour`} disabled={busy} value={HEX.test(draft) ? draft : "#111111"} onChange={(e) => { touched.current = true; setDraft(e.target.value); }} className="h-8 w-10 cursor-pointer rounded-[8px] border border-line-strong bg-card p-0.5" />
      </div>
    </div>
  );
}

/** A row of choices where the first is what the design does on its own. */
function Choice<T extends string>({ label, value, options, onPick, busy }: { label: string; value: T | undefined; options: { key: T | undefined; name: string }[]; onPick: (v: T | undefined) => void; busy: boolean }) {
  return (
    <div className="space-y-1.5">
      <p className="m-0 text-[13px] text-muted">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => <button key={o.name} type="button" disabled={busy} aria-pressed={value === o.key} className={chip(value === o.key)} onClick={() => onPick(o.key)}>{o.name}</button>)}
      </div>
    </div>
  );
}

const LOOK_KEYS = ["bg", "tint", "strength", "blur", "ink", "btn", "height", "size", "caps", "edge", "sticky", "wide"] as const;

/** How the bar at the top looks: its background, the colour of the words and button, its height and size, its edge, and whether it stays put. */
/** `other` is a design whose bar is not over a photo: it has no see-through choice. */
function LookPicker({ site, busy, onSave, other = false }: { site: MySite; busy: boolean; onSave: (input: Save) => Promise<void>; other?: boolean }) {
  const nav: NavLook = site.nav ?? {};
  const put = (patch: Partial<NavLook>) => {
    const next: Record<string, unknown> = { ...nav, ...patch };
    for (const k of Object.keys(next)) if (next[k] === undefined || next[k] === false) delete next[k];
    return onSave({ nav: Object.keys(next).length > 0 ? (next as NavLook) : null });
  };
  const bg = nav.bg === "clear" || nav.bg === "tint" ? nav.bg : "solid";
  const hero = site.pages.find((p) => p.key === "home")?.sections[0];
  const photo = hero?.type === "hero" && (["over", "slides", "tabs", "night"].includes(hero.variant));
  const [strength, setStrength] = useState(nav.strength ?? 85);
  const moved = useRef(false);
  useEffect(() => { setStrength(nav.strength ?? 85); }, [nav.strength]);
  useEffect(() => {
    if (!moved.current) return;
    const t = setTimeout(() => { moved.current = false; void put({ strength: strength >= 100 ? undefined : strength }); }, 600);
    return () => clearTimeout(t);
  }, [strength]); // eslint-disable-line react-hooks/exhaustive-deps
  const touched = LOOK_KEYS.some((k) => nav[k] !== undefined);

  return (
    <div className="space-y-4">
      <p className="m-0 text-sm font-semibold">Look of the menu</p>

      <Choice label="Background" value={bg} busy={busy} onPick={(v) => void put(v === "tint" ? { bg: "tint", tint: nav.tint ?? "#111111", strength: nav.strength ?? 85 } : { bg: v === "solid" ? undefined : v, tint: undefined, strength: undefined, blur: undefined })} options={[{ key: "solid" as const, name: "Solid" }, ...(other ? [] : [{ key: "clear" as const, name: "See-through" }]), { key: "tint" as const, name: "Tinted" }]} />
      {bg === "clear" && <p className="m-0 -mt-2 text-[12px] text-muted">{photo ? "The menu sits over the photo at the top of your home page. On other pages it has no background." : "The menu has no background of its own. Put a photo with words at the top of your home page and it sits over the photo."}</p>}

      {bg === "tint" && (
        <div className="space-y-3 rounded-[12px] border border-line p-3">
          <Colour label="Tint" auto={false} value={nav.tint ?? "#111111"} swatches={["#111111", "#1f3d36", "#1e3a8a", "#7f1d1d", "#ffffff", "#f5efe6"]} busy={busy} onPick={(v) => void put({ tint: v })} />
          <label className="block">
            <span className="text-[13px] text-muted">How solid: {strength}%</span>
            <input type="range" min={10} max={100} step={5} value={strength} disabled={busy} onChange={(e) => { moved.current = true; setStrength(Number(e.target.value)); }} className="mt-1 block w-full" aria-label="How solid the tint is" />
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-[13px]">
            <input type="checkbox" checked={!!nav.blur} disabled={busy} onChange={(e) => void put({ blur: e.target.checked || undefined })} /> Frosted: blur what is behind the menu
          </label>
        </div>
      )}

      <Colour label="Colour of the words" value={nav.ink} swatches={["#ffffff", "#111111", "#f5c542", "#dc2626"]} busy={busy} onPick={(v) => void put({ ink: v })} />
      <Colour label="Colour of the button" value={nav.btn} swatches={["#111111", "#ffffff", "#dc2626", "#15803d", "#f5c542", "#1d4ed8"]} busy={busy} onPick={(v) => void put({ btn: v })} />
      <Choice label="Height" value={nav.height} busy={busy} onPick={(v) => void put({ height: v })} options={[{ key: "slim", name: "Slim" }, { key: undefined, name: "Normal" }, { key: "roomy", name: "Roomy" }]} />
      <Choice label="Size of the words" value={nav.size} busy={busy} onPick={(v) => void put({ size: v })} options={[{ key: "sm", name: "Small" }, { key: undefined, name: "Normal" }, { key: "lg", name: "Large" }]} />
      <Choice label="Capital letters" value={nav.caps} busy={busy} onPick={(v) => void put({ caps: v })} options={[{ key: undefined, name: "As the design has them" }, { key: "on", name: "Capitals" }, { key: "off", name: "Normal" }]} />
      <Choice label="Edge" value={nav.edge} busy={busy} onPick={(v) => void put({ edge: v })} options={[{ key: undefined, name: "None" }, { key: "line", name: "A line" }, { key: "shadow", name: "A shadow" }]} />

      <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold">
        <input type="checkbox" checked={!!nav.wide} disabled={busy} onChange={(e) => void put({ wide: e.target.checked || undefined })} /> Menu runs from edge to edge of the screen
      </label>

      <div className="space-y-1">
        <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold">
          <input type="checkbox" checked={!!nav.sticky} disabled={busy} onChange={(e) => void put({ sticky: e.target.checked || undefined })} /> Stays at the top when visitors scroll
        </label>
        {nav.sticky && bg === "clear" && photo && <p className="m-0 text-[12px] text-muted">While the menu sits over the photo it scrolls away with the photo. Give it a tint to keep it on screen.</p>}
      </div>

      {touched && <button type="button" disabled={busy} className={smallButton} onClick={() => void put(Object.fromEntries(LOOK_KEYS.map((k) => [k, undefined])) as Partial<NavLook>)}>Back to the design’s look</button>}
    </div>
  );
}

/** The website's menu: how it looks across the top, then the pages, links and buttons in it. */
export function NavGroup({ site, busy, onSave }: { site: MySite; busy: boolean; onSave: (input: Save) => Promise<void> }) {
  return (
    <div className="space-y-6">
      {STYLED.includes(site.templateKey) && <LayoutPicker site={site} busy={busy} onSave={onSave} />}
      <LookPicker site={site} busy={busy} onSave={onSave} other={!NAV_DESIGNS.includes(site.templateKey) && site.templateKey !== "orbit"} />
      <PhonePicker site={site} busy={busy} onSave={onSave} />
      <MenuItems site={site} busy={busy} onSave={onSave} />
    </div>
  );
}

type Phone = NonNullable<NonNullable<MySite["nav"]>["mobile"]>;

/** A tiny drawing of the phone menu. */
function PhoneSketch({ kind }: { kind: Phone }) {
  const bar = <><rect x="2" y="2" width="30" height="3" rx="1.5" fill="currentColor" opacity=".7" /><rect x="26" y="2" width="6" height="3" rx="1.5" fill="currentColor" /></>;
  return (
    <svg viewBox="0 0 34 44" width="34" height="44" aria-hidden="true" className="block">
      <rect x=".75" y=".75" width="32.5" height="42.5" rx="4" fill="none" stroke="currentColor" opacity=".5" />
      {kind === "full" && <><rect x="3" y="3" width="28" height="38" rx="2" fill="currentColor" opacity=".18" /><rect x="8" y="13" width="18" height="2.5" rx="1.25" fill="currentColor" /><rect x="8" y="20" width="18" height="2.5" rx="1.25" fill="currentColor" /><rect x="8" y="27" width="18" height="2.5" rx="1.25" fill="currentColor" /></>}
      {kind === "drawer" && <><rect x="3" y="3" width="28" height="38" rx="2" fill="currentColor" opacity=".08" /><rect x="14" y="3" width="17" height="38" rx="2" fill="currentColor" opacity=".25" /><rect x="17" y="12" width="11" height="2.5" rx="1.25" fill="currentColor" /><rect x="17" y="19" width="11" height="2.5" rx="1.25" fill="currentColor" /></>}
      {kind === "dropdown" && <><g transform="translate(1 3)">{bar}</g><rect x="3" y="12" width="28" height="18" rx="2" fill="currentColor" opacity=".25" /><rect x="7" y="16" width="18" height="2.5" rx="1.25" fill="currentColor" /><rect x="7" y="22" width="18" height="2.5" rx="1.25" fill="currentColor" /></>}
      {kind === "bottom" && <><g transform="translate(1 3)">{bar}</g><rect x="3" y="35" width="28" height="6" rx="2" fill="currentColor" opacity=".3" /><circle cx="9" cy="38" r="1.6" fill="currentColor" /><circle cx="17" cy="38" r="1.6" fill="currentColor" /><circle cx="25" cy="38" r="1.6" fill="currentColor" /></>}
      {kind === "strip" && <><g transform="translate(1 3)">{bar}</g><rect x="4" y="13" width="6" height="2.2" rx="1.1" fill="currentColor" /><rect x="13" y="13" width="6" height="2.2" rx="1.1" fill="currentColor" opacity=".5" /><rect x="22" y="13" width="8" height="2.2" rx="1.1" fill="currentColor" opacity=".5" /></>}
    </svg>
  );
}

const PHONES: { key: Phone; name: string }[] = [
  { key: "strip", name: "Scroll strip" },
  { key: "full", name: "Full screen" },
  { key: "drawer", name: "Side drawer" },
  { key: "dropdown", name: "Dropdown" },
  { key: "bottom", name: "Bottom bar" },
];

/** How the menu looks on a phone. */
function PhonePicker({ site, busy, onSave }: { site: MySite; busy: boolean; onSave: (input: Save) => Promise<void> }) {
  const current: Phone = site.nav?.mobile ?? (site.templateKey === "orbit" ? "dropdown" : "strip");
  return (
    <div className="space-y-2">
      <p className="m-0 text-sm font-semibold">Menu on a phone</p>
      <div className="grid grid-cols-3 gap-2">
        {PHONES.map((p) => (
          <button key={p.key} type="button" disabled={busy} aria-pressed={current === p.key} onClick={() => void onSave({ nav: { ...site.nav, mobile: p.key } })} className={cn("flex cursor-pointer flex-col items-center gap-1.5 rounded-[12px] border px-1.5 py-2.5 text-ink", current === p.key ? "border-brand-500 bg-brand-500/10" : "border-line-strong bg-card hover:border-ink/40")}>
            <PhoneSketch kind={p.key} />
            <span className="text-center text-[12px] font-semibold leading-tight">{p.name}</span>
          </button>
        ))}
      </div>
      {current === "bottom" && <p className="m-0 text-[12px] text-muted">The bottom bar shows up to four links with an icon each. With more, the last place is “More”. Pick each icon when you open an item below.</p>}
    </div>
  );
}
