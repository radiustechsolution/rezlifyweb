"use client";

import { useEffect, useState } from "react";
import { addChoices, namedPreset, sectionName } from "@/lib/named-sections";
import { sectionTypesFor, SECTION_TYPES, variantsFor, type SitePage, type SiteSection } from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { fieldClass, Group, Panel, smallButton } from "./Group";
import { Ico } from "./icons";
import { sectionLabel, sectionSummary } from "./SectionEditor";

type Props = {
  pages: SitePage[];
  page: SitePage;
  template: string;
  selectedId: number | null;
  busy: boolean;
  readyShop?: SitePage;
  onPage: (id: number) => void;
  onSelect: (id: number) => void;
  onMovePage: (index: number, by: -1 | 1) => void;
  onPageChange: (id: number, input: { title?: string; is_visible?: boolean; show_in_menu?: boolean; menu_parent?: string | null }, done?: string) => void;
  onRemovePage: (page: SitePage) => void;
  onAddPage: (title: string) => Promise<void>;
  onMoveSection: (index: number, by: -1 | 1) => void;
  onReorderSections: (from: number, to: number) => void;
  onToggleSection: (section: SiteSection) => void;
  onRemoveSection: (section: SiteSection) => void;
  onAddSection: (type: string, variant: string, content?: Record<string, unknown>) => Promise<void>;
};

/** Puts a page under another in the menu, so a visitor sees it in a dropdown. One level only. */
function UnderPage({ page, pages, busy, onChange }: { page: SitePage; pages: SitePage[]; busy: boolean; onChange: (parent: string | null) => void }) {
  const hasChildren = pages.some((x) => x.menuParent === page.key);
  const options = pages.filter((x) => x.key !== "home" && x.key !== page.key && x.showInMenu && !x.menuParent);
  const value = page.menuParent && options.some((x) => x.key === page.menuParent) ? page.menuParent : "";
  if (hasChildren) return <p className="m-0 text-[12px] text-subtle">Other pages are shown under this one in the menu.</p>;
  if (options.length === 0) return null;

  return (
    <label className="block text-[12px] font-semibold text-muted">
      Show in the menu
      <select className={cn(fieldClass, "mt-1")} value={value} disabled={busy} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">On its own</option>
        {options.map((x) => <option key={x.key} value={x.key}>Under {x.title}</option>)}
      </select>
    </label>
  );
}

/** The left column: what is on the website. Pages first, then the sections of the chosen page. */
export function PagesPanel(p: Props) {
  const [drag, setDrag] = useState<{ from: number; over: number | null } | null>(null);
  const [order, setOrder] = useState<number[] | null>(null);
  const serverOrder = p.page.sections.map((x) => x.id).join(",");
  // A dropped section stays where it was dropped until the saved order arrives.
  useEffect(() => setOrder(null), [serverOrder, p.page.id]);
  const sections = order ? order.map((id) => p.page.sections.find((x) => x.id === id)).filter((x): x is SiteSection => !!x) : p.page.sections;

  function drop(to: number) {
    if (!drag || drag.from === to) return setDrag(null);
    const ids = sections.map((x) => x.id);
    const [moved] = ids.splice(drag.from, 1);
    ids.splice(to, 0, moved);
    setOrder(ids);
    setDrag(null);
    p.onReorderSections(drag.from, to);
  }

  return (
    <Panel>
      {p.readyShop && (
        <div className="border-b border-line bg-amber-400/15 px-4 py-3 text-sm">
          <p className="m-0 font-semibold">Your shop is ready</p>
          <p className="m-0 mt-0.5 text-muted">You have products, but the “{p.readyShop.title}” page is still hidden.</p>
          <button type="button" className={cn(smallButton, "mt-2")} disabled={p.busy} onClick={() => p.onPageChange(p.readyShop!.id, { is_visible: true }, "Page shown.")}>
            Show “{p.readyShop.title}”
          </button>
        </div>
      )}

      <Group title="Pages" icon="pages" hint={`${p.page.title} · ${p.pages.length} pages`}>
        <ul className="m-0 list-none space-y-1.5 p-0">
          {p.pages.map((pg, i) => (
            <li key={pg.id} className={cn("rounded-[10px] border", pg.id === p.page.id ? "border-ink" : "border-line")}>
              <button type="button" onClick={() => p.onPage(pg.id)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left">
                <span className={cn("truncate text-[14px] font-semibold", !pg.isVisible && "text-subtle line-through")}>{pg.title}</span>
                {!pg.showInMenu && <span className="shrink-0 text-[11px] text-subtle">not in menu</span>}
              </button>
              {pg.id === p.page.id && (
                <div className="space-y-2 border-t border-line px-2.5 py-2">
                  <PageName key={`${pg.id}-${pg.title}`} page={pg} busy={p.busy} onSave={(title) => p.onPageChange(pg.id, { title })} />
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" className={smallButton} disabled={p.busy || i === 0} onClick={() => p.onMovePage(i, -1)} aria-label="Move page up">↑</button>
                    <button type="button" className={smallButton} disabled={p.busy || i === p.pages.length - 1} onClick={() => p.onMovePage(i, 1)} aria-label="Move page down">↓</button>
                    {pg.key !== "home" && (
                      <>
                        <button type="button" className={smallButton} disabled={p.busy} onClick={() => p.onPageChange(pg.id, { is_visible: !pg.isVisible })}>{pg.isVisible ? "Hide" : "Show"}</button>
                        <button type="button" className={smallButton} disabled={p.busy} onClick={() => p.onPageChange(pg.id, { show_in_menu: !pg.showInMenu })}>{pg.showInMenu ? "Leave out of menu" : "Put in menu"}</button>
                        <button type="button" className={cn(smallButton, "text-red-600")} disabled={p.busy} onClick={() => p.onRemovePage(pg)}>Remove</button>
                      </>
                    )}
                  </div>
                  {pg.key !== "home" && pg.showInMenu && (
                    <UnderPage page={pg} pages={p.pages} busy={p.busy} onChange={(menu_parent) => p.onPageChange(pg.id, { menu_parent }, menu_parent ? "Page moved under it." : "Page back in the main menu.")} />
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
        <AddPage busy={p.busy} onAdd={p.onAddPage} />
      </Group>

      <Group title={`On the ${p.page.title} page`} icon="menu" hint={`${p.page.sections.length} sections`} defaultOpen>
        <ul className="m-0 list-none space-y-1.5 p-0">
          {sections.map((s, i) => {
            const summary = sectionSummary(s);
            const on = s.id === p.selectedId;
            return (
              <li
                key={s.id}
                draggable={!p.busy}
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", String(s.id));
                  setDrag({ from: i, over: null });
                }}
                onDragOver={(e) => {
                  if (!drag) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (drag.over !== i) setDrag({ ...drag, over: i });
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  drop(i);
                }}
                onDragEnd={() => setDrag(null)}
                className={cn("group flex items-center gap-2.5 rounded-[12px] border p-1.5 transition-colors", drag?.from === i && "opacity-40", drag && drag.over === i && drag.from !== i && "ring-2 ring-brand-500", on ? "border-brand-500 bg-brand-50" : "border-line hover:border-line-strong hover:bg-sand/60", !s.isVisible && "border-dashed opacity-70")}>
                <span aria-hidden="true" title="Drag to move" className="hidden shrink-0 cursor-grab select-none px-0.5 text-[16px] leading-none text-subtle active:cursor-grabbing lg:block">⋮⋮</span>
                <button type="button" onClick={() => p.onSelect(s.id)} aria-pressed={on} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px]", on ? "bg-brand-500 text-white" : "bg-sand text-ink-3")}><Ico name={s.type} /></span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold leading-tight">{sectionName(s, sectionLabel(s.type))}</span>
                    <span className="block truncate text-[12px] text-muted">{s.isVisible ? summary || "Showing" : "Hidden from your website"}</span>
                  </span>
                </button>
                <span className={cn("shrink-0 items-center gap-1", on ? "flex" : "flex lg:hidden lg:group-focus-within:flex lg:group-hover:flex")}>
                  <button type="button" className={cn(smallButton, "px-2")} disabled={p.busy || i === 0} onClick={() => p.onMoveSection(i, -1)} aria-label="Move section up">↑</button>
                  <button type="button" className={cn(smallButton, "px-2")} disabled={p.busy || i === p.page.sections.length - 1} onClick={() => p.onMoveSection(i, 1)} aria-label="Move section down">↓</button>
                  <button type="button" className={cn(smallButton, "px-2")} disabled={p.busy} onClick={() => p.onToggleSection(s)}>{s.isVisible ? "Hide" : "Show"}</button>
                  {!s.isVisible && <button type="button" className={cn(smallButton, "px-2 text-red-600")} disabled={p.busy} onClick={() => p.onRemoveSection(s)} aria-label={`Delete this ${sectionName(s, sectionLabel(s.type))} section`}>Delete</button>}
                </span>
              </li>
            );
          })}
          {sections.length === 0 && <li className="rounded-[10px] border border-dashed border-line-strong p-4 text-center text-[13px] text-muted">Nothing on this page yet.</li>}
        </ul>
        <AddSection template={p.template} busy={p.busy} onAdd={p.onAddSection} />
      </Group>
    </Panel>
  );
}

function AddPage({ busy, onAdd }: { busy: boolean; onAdd: (title: string) => Promise<void> }) {
  const [title, setTitle] = useState("");
  return (
    <form
      className="mt-3 flex gap-1.5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim()) return;
        await onAdd(title.trim());
        setTitle("");
      }}
    >
      <input className={fieldClass} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="New page, e.g. About" aria-label="New page name" />
      <button type="submit" disabled={busy || !title.trim()} className={cn(smallButton, "h-10 shrink-0")}>Add</button>
    </form>
  );
}

function PageName({ page, busy, onSave }: { page: SitePage; busy: boolean; onSave: (title: string) => void }) {
  const [title, setTitle] = useState(page.title);
  return (
    <input
      className={fieldClass}
      value={title}
      maxLength={80}
      disabled={busy}
      aria-label="Page name"
      onChange={(e) => setTitle(e.target.value)}
      onBlur={() => title.trim() && title.trim() !== page.title && onSave(title.trim())}
    />
  );
}

function AddSection({ template, busy, onAdd }: { template: string; busy: boolean; onAdd: (type: string, variant: string, content?: Record<string, unknown>) => Promise<void> }) {
  const types = sectionTypesFor(template);
  const choices = addChoices(types, template);
  const [type, setType] = useState(types[0].type);
  return (
    <div className="mt-3 flex gap-1.5">
      <select className={fieldClass} value={type} onChange={(e) => setType(e.target.value)} aria-label="Kind of section">
        {choices.map((t) => (
          <option key={t.type} value={t.type}>{t.label}</option>
        ))}
      </select>
      <button type="button" disabled={busy} onClick={() => { const named = namedPreset(type, template); void (named ? onAdd(named.type, named.variant, named.content) : onAdd(type, variantsFor(type, template)[0].key)); }} className="inline-flex h-10 shrink-0 items-center gap-1 rounded-[10px] bg-brand-500 px-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50">
        <Ico name="plus" className="size-4" />Add
      </button>
    </div>
  );
}
