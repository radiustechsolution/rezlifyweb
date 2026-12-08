"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFeature } from "@/lib/features-client";
import { siteProgress } from "@/lib/site-checklist";
import { SetupChecklist } from "./SetupChecklist";
import { useSessionStatus } from "@/lib/session";
import {
  addPage,
  addSection,
  aiFillSite,
  COLOUR_FIELDS,
  deletePage,
  deleteSection,
  fetchMySite,
  listFor,
  MAX_SECTION_PHOTOS,
  MOVING_PARTS,
  NEW_SECTION_CONTENT,
  orderPages,
  orderSections,
  photoSlotsFor,
  publishSite,
  saveSection,
  saveSite,
  saveSocial,
  SECTION_TYPES,
  savePage,
  switchDesign,
  undoDesign,
  SOCIAL_PLATFORMS,
  uploadSitePhoto,
  variantsFor,
  type MySite,
  type PhotoSlot,
  type SitePage,
  type SiteSection,
} from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { AiFillPanel } from "./AiFillPanel";
import { DesignSwitcher } from "./DesignSwitcher";
import { ListEditor } from "./ListEditor";
import { StartWebsite } from "./StartWebsite";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";

type Tab = "look" | "details" | "social";

/** The owner's website: start one, then arrange pages and sections, change the look, and publish. */
export function WebsiteBuilder() {
  const status = useSessionStatus();
  const [site, setSite] = useState<MySite | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [pageId, setPageId] = useState<number | null>(null);
  // The section the checklist sent the owner to. `n` changes on every jump so the same section can be opened again.
  const [jump, setJump] = useState<{ sectionId: number; n: number } | null>(null);
  const [tab, setTab] = useState<Tab>("look");
  const [preview, setPreview] = useState<"off" | "desktop" | "phone">("off");
  const [version, setVersion] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const succeeded = useRef(false);
  const aiFill = useFeature("siteFill");

  useEffect(() => {
    if (status === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/website")}`);
    if (status !== "authenticated") return;
    fetchMySite()
      .then(setSite)
      .catch((e) => setError(e instanceof Error ? e.message : "We couldn't load your website."));
  }, [status]);

  const flash = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
  }, []);

  /** Runs one change, then shows what the server says the website now looks like. */
  const run = useCallback(
    async (change: () => Promise<MySite | { data: MySite; message?: string }>, done?: string) => {
      setBusy(true);
      try {
        const result = await change();
        const next = "data" in result ? result.data : result;
        setSite(next);
        setVersion((v) => v + 1);
        const message = done ?? ("message" in result ? result.message : undefined);
        if (message) flash(message);
        succeeded.current = true;
      } catch (e) {
        flash(e instanceof Error ? e.message : "Something went wrong.");
        succeeded.current = false;
      } finally {
        setBusy(false);
      }
    },
    [flash],
  );

  if (error) return <p className="text-center text-sm text-muted">{error}</p>;
  if (site === undefined) return <p className="text-sm text-muted">Loading…</p>;
  if (site === null) return <StartWebsite defaultTitle="" onStarted={(s, note) => {
    setSite(s);
    if (note) flash(note);
  }} />;

  const page = site.pages.find((p) => p.id === pageId) ?? site.pages[0];
  // Products exist but the page that shows them is still hidden: say so, with a button to fix it.
  const progress = siteProgress(site);
  const readyShop = site.productCount > 0 ? site.pages.find((p) => !p.isVisible && p.sections.some((s) => s.type === "products")) : undefined;

  function movePage(index: number, by: -1 | 1) {
    const ids = site!.pages.map((p) => p.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id);
    void run(() => orderPages(ids));
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/account/business" className="text-sm font-semibold text-muted hover:text-ink">
        ← Your business
      </Link>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{site.title}</h1>
          <p className="mt-1 text-sm text-muted">
            {site.name ? `${site.name}.rezlify.com` : "No address yet. Add one under Details to publish."} ·{" "}
            {site.publishedAt ? (site.hasUnpublishedChanges ? "Live, with changes not yet published" : "Live and up to date") : "Not published yet"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <Link href="/account/website/orders" className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold hover:border-ink/40">
          Orders
        </Link>
        <Link href="/account/website/enquiries" className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold hover:border-ink/40">
          Enquiries
          {site.newEnquiries > 0 && (
            <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[12px] font-bold leading-5 text-white" aria-label={`${site.newEnquiries} new`}>
              {site.newEnquiries}
            </span>
          )}
        </Link>
        <Link href="/account/website/earnings" className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold hover:border-ink/40">
          Earnings
        </Link>
        <Link href="/account/website/products" className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold hover:border-ink/40">
          Products
        </Link>
        {aiFill && (
          <button type="button" onClick={() => setAiOpen(!aiOpen)} aria-pressed={aiOpen} className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold hover:border-ink/40">
            Fill in with AI
          </button>
        )}
        <button type="button" onClick={() => setPreview(preview === "off" ? "desktop" : "off")} aria-pressed={preview !== "off"} className="inline-flex h-11 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold hover:border-ink/40">
          {preview === "off" ? "Show preview" : "Hide preview"}
        </button>
        <button
          type="button"
          disabled={busy || (!!site.publishedAt && !site.hasUnpublishedChanges)}
          onClick={() => {
            if (progress.placeholders > 0 && !window.confirm(`${progress.placeholders} ${progress.placeholders === 1 ? "piece of text still has" : "pieces of text still have"} [brackets] in it, and visitors would see them. Publish anyway?`)) return;
            void run(publishSite);
          }}
          className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50"
        >
          {site.publishedAt ? "Publish changes" : "Publish website"}
        </button>
        </div>
      </div>

      {aiOpen && aiFill && (
        <AiFillPanel
          busy={busy}
          onClose={() => setAiOpen(false)}
          onFill={(description) => run(() => aiFillSite(description))}
        />
      )}

      {preview !== "off" && (
        <div className="mt-4 rounded-[16px] border border-line bg-sand p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[13px] text-muted">How your website looks right now, including changes not yet published.</span>
            <span className="inline-flex rounded-[10px] border border-line-strong p-0.5">
              {(["desktop", "phone"] as const).map((m) => (
                <button key={m} type="button" aria-pressed={preview === m} onClick={() => setPreview(m)} className={cn("h-8 rounded-[8px] px-3 text-[13px] font-semibold capitalize", preview === m ? "bg-ink text-white" : "text-muted hover:text-ink")}>
                  {m}
                </button>
              ))}
            </span>
          </div>
          <iframe
            key={`${version}-${page.slug}`}
            title="Website preview"
            src={`/site-preview/${page.slug}`}
            className={cn("mx-auto block h-[70vh] rounded-[12px] border border-line-strong bg-white", preview === "phone" ? "w-[390px] max-w-full" : "w-full")}
          />
        </div>
      )}

      {notice && (
        <p role="status" className="mt-3 rounded-[10px] bg-ink px-4 py-2.5 text-sm font-medium text-white">
          {notice}
        </p>
      )}

      <SetupChecklist progress={progress} onJump={(t) => { setPageId(t.pageId); setJump({ sectionId: t.sectionId, n: (jump?.n ?? 0) + 1 }); }} />

      <div className="mt-6 grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)_300px]">
        {/* Pages */}
        <aside aria-label="Pages">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted">Pages</h2>
          {readyShop && (
            <div className="mt-2 rounded-[12px] border border-line-strong bg-card p-3 text-sm">
              <p className="m-0 font-semibold">Your shop is ready</p>
              <p className="m-0 mt-0.5 text-muted">You have products, but the “{readyShop.title}” page is still hidden.</p>
              <button type="button" className={cn(small, "mt-2")} disabled={busy} onClick={() => void run(() => savePage(readyShop.id, { is_visible: true }), "Page shown.")}>
                Show “{readyShop.title}”
              </button>
            </div>
          )}
          <ul className="mt-2 space-y-1.5">
            {site.pages.map((p, i) => (
              <li key={p.id} className={cn("rounded-[12px] border bg-card", p.id === page.id ? "border-ink" : "border-line")}>
                <button type="button" onClick={() => setPageId(p.id)} className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left">
                  <span className={cn("truncate text-sm font-semibold", !p.isVisible && "text-subtle line-through")}>{p.title}</span>
                  {!p.showInMenu && <span className="shrink-0 text-[11px] text-subtle">not in menu</span>}
                </button>
                {p.id === page.id && (
                  <div className="flex flex-wrap gap-1.5 border-t border-line px-2.5 py-2">
                    <button type="button" className={small} disabled={busy || i === 0} onClick={() => movePage(i, -1)} aria-label="Move page up">↑</button>
                    <button type="button" className={small} disabled={busy || i === site.pages.length - 1} onClick={() => movePage(i, 1)} aria-label="Move page down">↓</button>
                    {p.key !== "home" && (
                      <>
                        <button type="button" className={small} disabled={busy} onClick={() => void run(() => savePage(p.id, { is_visible: !p.isVisible }))}>{p.isVisible ? "Hide" : "Show"}</button>
                        <button type="button" className={small} disabled={busy} onClick={() => void run(() => savePage(p.id, { show_in_menu: !p.showInMenu }))}>{p.showInMenu ? "Leave out of menu" : "Put in menu"}</button>
                        <button
                          type="button"
                          className={cn(small, "text-red-600")}
                          disabled={busy}
                          onClick={() => window.confirm(`Remove the page "${p.title}" and everything on it?`) && void run(() => deletePage(p.id), "Page removed.")}
                        >
                          Remove
                        </button>
                      </>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <AddPage busy={busy} onAdd={(title) => run(() => addPage(title).then((r) => { setPageId(r.created); return r; }))} />
        </aside>

        {/* Sections of the chosen page */}
        <section aria-label={`Sections on ${page.title}`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted">{page.title}</h2>
            <PageName key={`${page.id}-${page.title}`} page={page} busy={busy} onSave={(title) => run(() => savePage(page.id, { title }))} />
          </div>

          <ul className="mt-2 space-y-3">
            {page.sections.map((s, i) => (
              <SectionCard
                key={jump?.sectionId === s.id ? `${s.id}-jump-${jump.n}` : s.id}
                focused={jump?.sectionId === s.id}
                section={s}
                template={site.templateKey}
                first={i === 0}
                last={i === page.sections.length - 1}
                busy={busy}
                onMove={(by) => {
                  const ids = page.sections.map((x) => x.id);
                  const [id] = ids.splice(i, 1);
                  ids.splice(i + by, 0, id);
                  void run(() => orderSections(page.id, ids));
                }}
                onChange={(input) => run(() => saveSection(s.id, input))}
                onRemove={() => window.confirm("Remove this section? Its words and photos go with it. You can hide it instead.") && void run(() => deleteSection(s.id), "Section removed.")}
              />
            ))}
            {page.sections.length === 0 && <li className="rounded-[12px] border border-dashed border-line-strong p-6 text-center text-sm text-muted">This page has no sections yet. Add one below.</li>}
          </ul>

          <AddSection template={site.templateKey} busy={busy} onAdd={(type, variant) => run(() => addSection(page.id, { type, variant, content: NEW_SECTION_CONTENT[type] }))} />
        </section>

        {/* Look, details, social */}
        <aside aria-label="Website settings" className="lg:sticky lg:top-4 lg:self-start">
          <div className="flex gap-1 rounded-[12px] bg-line/60 p-1" role="tablist">
            {([["look", "Look"], ["details", "Details"], ["social", "Social"]] as const).map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={cn("h-9 flex-1 rounded-[9px] text-sm font-semibold", tab === key ? "bg-card shadow-sm" : "text-muted")}>
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3 rounded-[16px] border border-line bg-card p-4">
            {tab === "look" && (
              <LookTab
                site={site}
                busy={busy}
                onSave={(input) => run(() => saveSite(input))}
                onSwitch={async (key) => {
                  // The new design starts with starter words, so offer AI to write them.
                  await run(() => switchDesign(key));
                  if (succeeded.current) {
                    setPageId(null);
                    if (aiFill) setAiOpen(true);
                  }
                }}
                onUndo={() => run(() => undoDesign()).then(() => setPageId(null))}
              />
            )}
            {tab === "details" && <DetailsTab site={site} busy={busy} onSave={(input) => run(() => saveSite(input), "Saved.")} />}
            {tab === "social" && <SocialTab site={site} busy={busy} onSave={(links) => run(() => saveSocial(links), "Saved.")} />}
          </div>
        </aside>
      </div>
    </div>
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
      <input className={field} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="New page, e.g. About" aria-label="New page name" />
      <button type="submit" disabled={busy || !title.trim()} className={cn(small, "h-10 shrink-0")}>Add</button>
    </form>
  );
}

function PageName({ page, busy, onSave }: { page: SitePage; busy: boolean; onSave: (title: string) => Promise<void> }) {
  const [title, setTitle] = useState(page.title);
  return (
    <input
      className={cn(field, "max-w-[220px]")}
      value={title}
      maxLength={80}
      disabled={busy}
      aria-label="Page name"
      onChange={(e) => setTitle(e.target.value)}
      onBlur={() => title.trim() && title.trim() !== page.title && void onSave(title.trim())}
    />
  );
}

function AddSection({ template, busy, onAdd }: { template: string; busy: boolean; onAdd: (type: string, variant: string) => Promise<void> }) {
  const [type, setType] = useState(SECTION_TYPES[0].type);
  return (
    <div className="mt-4 flex gap-2">
      <select className={field} value={type} onChange={(e) => setType(e.target.value)} aria-label="Kind of section">
        {SECTION_TYPES.map((t) => (
          <option key={t.type} value={t.type}>{t.label}</option>
        ))}
      </select>
      <button type="button" disabled={busy} onClick={() => void onAdd(type, variantsFor(type, template)[0].key)} className="inline-flex h-10 shrink-0 items-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
        Add section
      </button>
    </div>
  );
}

function SectionCard({
  focused,
  section,
  template,
  first,
  last,
  busy,
  onMove,
  onChange,
  onRemove,
}: {
  /** Sent here by the checklist: start open and scroll into view. */
  focused: boolean;
  section: SiteSection;
  template: string;
  first: boolean;
  last: boolean;
  busy: boolean;
  onMove: (by: -1 | 1) => void;
  onChange: (input: Parameters<typeof saveSection>[1]) => Promise<void>;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(focused);
  const card = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (focused) card.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focused]);
  const label = SECTION_TYPES.find((t) => t.type === section.type)?.label ?? section.type;
  const variants = variantsFor(section.type, template);

  return (
    <li ref={card} className={cn("scroll-mt-24 rounded-[14px] border bg-card", section.isVisible ? (focused ? "border-ink" : "border-line") : "border-dashed border-line-strong opacity-70")}>
      <div className="flex flex-wrap items-center gap-2 p-3">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-w-0 flex-1 text-left">
          <span className="block text-[15px] font-bold">{label}</span>
          <span className="block truncate text-[13px] text-muted">{section.isVisible ? "Showing" : "Hidden from your website"}</span>
        </button>
        <button type="button" className={small} disabled={busy || first} onClick={() => onMove(-1)} aria-label="Move up">↑</button>
        <button type="button" className={small} disabled={busy || last} onClick={() => onMove(1)} aria-label="Move down">↓</button>
        <button type="button" className={small} disabled={busy} onClick={() => void onChange({ is_visible: !section.isVisible })}>{section.isVisible ? "Hide" : "Show"}</button>
      </div>

      {open && (
        <div className="space-y-4 border-t border-line p-3">
          {variants.length > 1 && (
            <label className="block">
              <span className="text-[13px] font-semibold">Style</span>
              <select className={cn(field, "mt-1")} value={section.variant} disabled={busy} onChange={(e) => void onChange({ variant: e.target.value })}>
                {variants.map((v) => (
                  <option key={v.key} value={v.key}>{v.label}</option>
                ))}
              </select>
            </label>
          )}

          <fieldset>
            <legend className="text-[13px] font-semibold">Moving parts</legend>
            <div className="mt-1.5 space-y-1.5">
              {MOVING_PARTS.map((part) => {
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

          <PhotoSlots slots={photoSlotsFor(section.type, section.variant)} content={section.content} busy={busy} onSave={(content) => onChange({ content })} />

          {listFor(section.type, template) && <ListEditor kind={listFor(section.type, template)!} content={section.content} busy={busy} onSave={(content) => onChange({ content })} />}

          <TextFields content={section.content} busy={busy} onSave={(content) => onChange({ content })} />

          <button type="button" onClick={onRemove} disabled={busy} className="text-[13px] font-semibold text-red-600 hover:underline">
            Remove this section
          </button>
        </div>
      )}
    </li>
  );
}

/** The pictures a section shows: add, replace or remove them. */
function PhotoSlots({ slots, content, busy, onSave }: { slots: PhotoSlot[]; content: Record<string, unknown>; busy: boolean; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const [sending, setSending] = useState<string | null>(null);
  const [error, setError] = useState("");
  if (slots.length === 0) return null;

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
      <p className="text-[13px] font-semibold">Photos</p>
      {slots.map((slot) => {
        const raw = content[slot.key];
        const photos = slot.many ? (Array.isArray(raw) ? (raw as string[]) : []) : typeof raw === "string" && raw ? [raw] : [];
        const full = slot.many && photos.length >= MAX_SECTION_PHOTOS;
        return (
          <div key={slot.key}>
            <span className="text-[12px] text-muted">{slot.label}</span>
            <ul className="mt-1 flex flex-wrap gap-2">
              {photos.map((url, i) => (
                <li key={`${url}-${i}`} className="relative size-16 overflow-hidden rounded-[10px] border border-line-strong">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="size-full object-cover" />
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
                  <label className={cn("flex size-16 cursor-pointer items-center justify-center rounded-[10px] border border-dashed border-line-strong text-center text-[12px] font-semibold text-muted hover:text-ink", (busy || sending !== null) && "pointer-events-none opacity-50")}>
                    {sending === slot.key ? "Saving…" : slot.many || photos.length === 0 ? "+ Add" : "Change"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" multiple={slot.many} className="sr-only" disabled={busy || sending !== null} onChange={(e) => { void add(slot, e.target.files); e.target.value = ""; }} />
                  </label>
                </li>
              )}
            </ul>
          </div>
        );
      })}
      {error && <p role="alert" className="text-[13px] text-red-600">{error}</p>}
    </div>
  );
}

/** Every plain piece of text in a section (headline, intro, button label…) as a box to type in. */
function TextFields({ content, busy, onSave }: { content: Record<string, unknown>; busy: boolean; onSave: (content: Record<string, unknown>) => Promise<void> }) {
  const keys = Object.keys(content).filter((k) => typeof content[k] === "string" && k !== "photo");
  const [draft, setDraft] = useState<Record<string, string>>({});
  if (keys.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <p className="text-[13px] font-semibold">Words</p>
      {keys.map((key) => {
        const value = draft[key] ?? (content[key] as string);
        const long = value.length > 70 || value.includes("\n");
        const label = key.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ");
        const commit = () => {
          if (draft[key] !== undefined && draft[key] !== content[key]) void onSave({ ...content, [key]: draft[key] });
        };
        return (
          <label key={key} className="block">
            <span className="text-[12px] capitalize text-muted">{label}</span>
            {long ? (
              <textarea className={cn(field, "mt-0.5 h-24 py-2")} value={value} disabled={busy} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} onBlur={commit} />
            ) : (
              <input className={cn(field, "mt-0.5")} value={value} disabled={busy} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} onBlur={commit} />
            )}
          </label>
        );
      })}
    </div>
  );
}

function LookTab({ site, busy, onSave, onSwitch, onUndo }: { site: MySite; busy: boolean; onSave: (input: Parameters<typeof saveSite>[0]) => Promise<void>; onSwitch: (key: string) => Promise<void>; onUndo: () => Promise<void> }) {
  return (
    <div className="space-y-4">
      <DesignSwitcher site={site} busy={busy} onSwitch={onSwitch} onUndo={onUndo} />

      <div>
        <p className="text-sm font-semibold">Light or dark</p>
        <div className="mt-1.5 inline-flex rounded-[12px] border border-line-strong p-1">
          {(["light", "dark"] as const).map((m) => (
            <button key={m} type="button" disabled={busy} aria-pressed={site.mode === m} onClick={() => void onSave({ mode: m })} className={cn("h-9 rounded-[9px] px-4 text-sm font-semibold capitalize", site.mode === m ? "bg-ink text-white" : "text-muted hover:text-ink")}>
              {m}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold">Colours</p>
        <p className="text-[13px] text-muted">Leave a colour alone to keep the design&apos;s own.</p>
        <ul className="mt-2 space-y-2">
          {COLOUR_FIELDS.map((c) => {
            const value = site.colors[c.key];
            return (
              <li key={c.key} className="flex items-center justify-between gap-2">
                <span className="text-[13px]">{c.label}</span>
                <span className="flex items-center gap-2">
                  {value && (
                    <button type="button" disabled={busy} className="text-[12px] font-semibold text-muted hover:text-ink" onClick={() => void onSave({ colors: Object.fromEntries(Object.entries(site.colors).filter(([k]) => k !== c.key)) })}>
                      Reset
                    </button>
                  )}
                  <input type="color" aria-label={c.label} value={value ?? "#888888"} disabled={busy} onChange={(e) => void onSave({ colors: { ...site.colors, [c.key]: e.target.value.toUpperCase() } })} className="size-8 cursor-pointer rounded-[8px] border border-line-strong bg-card p-0.5" />
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function DetailsTab({ site, busy, onSave }: { site: MySite; busy: boolean; onSave: (input: Parameters<typeof saveSite>[0]) => Promise<void> }) {
  const [form, setForm] = useState({
    title: site.title,
    tagline: site.tagline ?? "",
    name: site.name ?? "",
    phone: site.contact.phone ?? "",
    whatsapp: site.contact.whatsapp ?? "",
    email: site.contact.email ?? "",
    address: site.contact.address ?? "",
    hours: site.contact.hours ?? "",
  });
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave({
          title: form.title.trim(),
          tagline: form.tagline.trim() || null,
          name: form.name.trim() || null,
          contact: { phone: form.phone, whatsapp: form.whatsapp, email: form.email, address: form.address, hours: form.hours },
        });
      }}
    >
      {([
        ["title", "Business name", ""],
        ["tagline", "One line about you", "What you do, in a few words"],
        ["name", "Website address (.rezlify.com)", "gracechapel"],
        ["phone", "Phone", "0803 123 4567"],
        ["whatsapp", "WhatsApp", "0803 123 4567"],
        ["email", "Email", ""],
        ["address", "Address", ""],
        ["hours", "Opening hours", "Mon–Sat, 8am–6pm"],
      ] as const).map(([key, label, placeholder]) => (
        <label key={key} className="block">
          <span className="text-[13px] font-semibold">{label}</span>
          <input className={cn(field, "mt-1")} value={form[key]} placeholder={placeholder} onChange={set(key)} />
        </label>
      ))}
      <button type="submit" disabled={busy || form.title.trim().length < 2} className="h-10 w-full rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
        Save
      </button>
    </form>
  );
}

function SocialTab({ site, busy, onSave }: { site: MySite; busy: boolean; onSave: (links: Record<string, string>) => Promise<void> }) {
  const [links, setLinks] = useState<Record<string, string>>(() => Object.fromEntries(site.social.map((s) => [s.platform, s.url])));

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void onSave(links);
      }}
    >
      <p className="text-[13px] text-muted">Only the ones you fill in show on your website.</p>
      {SOCIAL_PLATFORMS.map((p) => (
        <label key={p.key} className="block">
          <span className="text-[13px] font-semibold">{p.label}</span>
          <input className={cn(field, "mt-1")} value={links[p.key] ?? ""} placeholder={p.hint} autoCapitalize="none" onChange={(e) => setLinks({ ...links, [p.key]: e.target.value })} />
        </label>
      ))}
      <button type="submit" disabled={busy} className="h-10 w-full rounded-[10px] bg-ink text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
        Save
      </button>
    </form>
  );
}
