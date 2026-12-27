"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFeature } from "@/lib/features-client";
import { siteProgress } from "@/lib/site-checklist";
import { setCurrentSite } from "@/lib/site-current";
import { useSessionStatus } from "@/lib/session";
import {
  addPage,
  addSection,
  aiFillSite,
  deletePage,
  deleteSection,
  fetchMySite,
  NEW_SECTION_CONTENT,
  newContentFor,
  orderPages,
  orderSections,
  publishSite,
  saveSection,
  unlinkSection,
  saveSite,
  saveSocial,
  savePage,
  switchDesign,
  undoDesign,
  undoEdit,
  redoEdit,
  SiteError,
  type MySite,
} from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { AiFillPanel } from "./AiFillPanel";
import { BuilderLoading } from "./builder/BuilderLoading";
import { PagesPanel } from "./builder/PagesPanel";
import { PublishCheck } from "./PublishCheck";
import { PublishDialog } from "./PublishDialog";
import { SharePreview } from "./SharePreview";
import { DEVICE_WIDTHS, PreviewPane, type Device } from "./builder/PreviewPane";
import { endEditing, wordsOf } from "./builder/previewBridge";
import { writeWords, type Run } from "@/lib/rich";
import { Ico } from "./builder/icons";
import { SectionEditor } from "./builder/SectionEditor";
import { SiteSettings } from "./builder/SiteSettings";
import { SetupChecklist } from "./SetupChecklist";
import { StartWebsite } from "./StartWebsite";

type View = "pages" | "preview" | "settings";
type Theme = "light" | "dark";
const THEME_KEY = "rz_builder_theme";

/** The builder's own light or dark mode: what the owner chose last time, else the device's setting. */
function startTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}
const MANAGE = [
  ["Studio home", "/studio"],
  ["Orders", "/account/website/orders"],
  ["Enquiries", "/account/website/enquiries"],
  ["Earnings", "/account/website/earnings"],
  ["Products", "/account/website/products"],
  ["Galleries", "/account/website/galleries"],
] as const;

/** The owner's website: what is on it (left), how it looks (middle), and settings for what is chosen (right). */
export function WebsiteBuilder() {
  const status = useSessionStatus();
  const [site, setSite] = useState<MySite | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [pageId, setPageId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [view, setView] = useState<View>("preview");
  const [focusGroup, setFocusGroup] = useState<{ key: string; n: number } | null>(null);
  const [version, setVersion] = useState(0);
  const [aiOpen, setAiOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [checking, setChecking] = useState(false);
  const [theme, setTheme] = useState<Theme>(startTheme);
  const succeeded = useRef(false);
  const latest = useRef<MySite | null>(null);
  const editorBox = useRef<HTMLDivElement>(null);
  // A tap on a link or button's words in the preview: open that box in the panel.
  const [focusWords, setFocusWords] = useState<{ key: string; n: number } | null>(null);
  useEffect(() => {
    if (!focusWords) return;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => {
      const box = editorBox.current?.querySelector<HTMLElement>(`[data-field="${focusWords.key}"]`);
      box?.scrollIntoView({ block: "center", behavior: "smooth" });
      box?.focus({ preventScroll: true });
    }));
    return () => cancelAnimationFrame(frame);
  }, [focusWords]);
  // Choosing another section starts its controls at the top.
  useEffect(() => {
    editorBox.current?.scrollTo({ top: 0 });
  }, [selectedId]);
  const aiFill = useFeature("siteFill");

  useEffect(() => {
    if (status === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/website")}`);
    if (status !== "authenticated") return;
    // "?site=ID" opens that website; "?new=1" starts another. Either way the address is tidied afterwards.
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get("site");
    if (wanted) setCurrentSite(wanted);
    if (wanted) window.history.replaceState(null, "", "/account/website");
    (params.has("new") ? Promise.resolve(null) : fetchMySite())
      .then(setSite)
      .catch((e) => setError(e instanceof Error ? e.message : "We couldn't load your website."));
  }, [status]);

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // The choice just won't be remembered.
    }
  }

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
        latest.current = next;
      } catch (e) {
        flash(e instanceof Error ? e.message : "Something went wrong.");
        succeeded.current = false;
      } finally {
        setBusy(false);
      }
    },
    [flash],
  );

  // Ctrl+S (Cmd+S on a Mac): finish any typing, press the Save button of the panel being used, and say it is saved.
  useEffect(() => {
    const save = () => {
      const active = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
      endEditing();
      active?.blur();
      let pressed = false;
      editorBox.current?.querySelectorAll<HTMLButtonElement>("[data-save]:not([disabled])").forEach((button) => {
        if (button.dataset.save === "form" && !(active && button.closest("form")?.contains(active))) return;
        button.click();
        pressed = true;
      });
      if (!pressed) flash("All your changes are saved.");
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("rz-save", save);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("rz-save", save);
    };
  }, [flash]);

  // Undo and redo. Ctrl+Z / Cmd+Z goes back, Ctrl+Shift+Z or Ctrl+Y goes forward. Typing boxes keep the browser's own undo.
  const stepRef = useRef<(dir: "undo" | "redo") => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      const dir = k === "z" ? (e.shiftKey ? "redo" : "undo") : k === "y" && !e.shiftKey ? "redo" : null;
      if (!dir) return;
      const el = document.activeElement;
      if (el instanceof HTMLElement && (el.isContentEditable || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) return;
      e.preventDefault();
      stepRef.current(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (error) return <p className="p-6 text-center text-sm text-muted">{error}</p>;
  if (site === undefined) return <BuilderLoading label="Opening your website…" />;
  if (site === null)
    return (
      <div className={cn("flex h-dvh flex-col gap-2 overflow-hidden bg-sand p-2 text-ink sm:gap-3 sm:p-3", theme === "dark" && "builder-dark")}>
        <div className="flex shrink-0 items-center justify-between gap-3 rounded-[18px] border border-line bg-card px-3 py-2.5 shadow-card">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/account/websites" aria-label="Back to your websites" title="Back to your websites" className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand">
              <Ico name="back" />
            </Link>
            <div className="min-w-0">
              <p className="m-0 truncate text-[16px] font-extrabold tracking-[-0.01em]">New website</p>
              <p className="m-0 truncate text-[12px] text-muted">Rezlify Studio</p>
            </div>
          </div>
          <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch the builder to light mode" : "Switch the builder to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"} className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand">
            <Ico name={theme === "dark" ? "sun" : "moon"} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden px-1 sm:px-2">
          <StartWebsite defaultTitle="" onStarted={(s, note) => {
            window.history.replaceState(null, "", "/account/website");
            setSite(s);
            if (note) flash(note);
          }} />
        </div>
      </div>
    );

  const page = site.pages.find((p) => p.id === pageId) ?? site.pages[0];
  const selected = page.sections.find((s) => s.id === selectedId) ?? null;
  const progress = siteProgress(site);
  const live = !!site.publishedAt && !site.hasUnpublishedChanges;
  const readyShop = site.productCount > 0 ? site.pages.find((p) => !p.isVisible && p.sections.some((s) => s.type === "products")) : undefined;
  const history = site.history ?? { undo: 0, redo: 0 };

  /** One step back or forward. Typing in progress is saved first, and the page being worked on stays open. */
  function stepHistory(dir: "undo" | "redo") {
    if (busy || (dir === "undo" ? history.undo : history.redo) === 0) return;
    const key = page.key;
    endEditing();
    window.setTimeout(() => {
      void run(() => (dir === "undo" ? undoEdit() : redoEdit())).then(() => {
        setPageId(latest.current?.pages.find((p) => p.key === key)?.id ?? null);
        setSelectedId(null);
      });
    }, 400);
  }
  stepRef.current = stepHistory;

  function choosePage(id: number) {
    setPageId(id);
    setSelectedId(null);
  }

  function select(id: number) {
    setSelectedId(id);
    setView("settings");
  }

  /** A tap in the preview. Typing over words happens in the preview itself, so a phone stays there. */
  function pick(id: number, how?: { field?: string; typing?: boolean }) {
    setSelectedId(id);
    if (!how?.typing) setView("settings");
    if (how?.field) setFocusWords({ key: how.field, n: Date.now() });
  }

  /** A tap on the top bar or the foot of the preview: its settings open. `probe` only asks whether they would. */
  function barTap(which: "menu" | "footer", probe?: boolean): boolean {
    if (probe) return true;
    setSelectedId(null);
    setView("settings");
    setFocusGroup({ key: which, n: Date.now() });
    return true;
  }

  function editWords(id: number, key: string, value: string, runs?: Run[] | null) {
    const section = page.sections.find((s) => s.id === id);
    if (!section) return;
    const content = writeWords(section.content as Record<string, unknown>, key, value, runs ?? null);
    void run(() => saveSection(id, { content }));
  }

  function movePage(index: number, by: -1 | 1) {
    const ids = site!.pages.map((p) => p.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id);
    void run(() => orderPages(ids));
  }

  function moveSection(index: number, by: -1 | 1) {
    const ids = page.sections.map((x) => x.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id);
    void run(() => orderSections(page.id, ids));
  }

  function reorderSections(from: number, to: number) {
    const ids = page.sections.map((x) => x.id);
    const [id] = ids.splice(from, 1);
    ids.splice(to, 0, id);
    void run(() => orderSections(page.id, ids));
  }

  function publish() {
    setChecking(false);
    void run(async () => {
      try {
        return await publishSite();
      } catch (e) {
        // 402: this website has to be paid for first. Open the payment window instead of showing an error.
        if (e instanceof SiteError && e.status === 402) setPaying(true);
        throw e instanceof SiteError && e.status === 402 ? new Error("This website needs payment before it goes live.") : e;
      }
    });
  }

  return (
    <div className={cn("flex h-dvh flex-col gap-2 overflow-hidden bg-sand p-2 text-ink sm:gap-3 sm:p-3", theme === "dark" && "builder-dark")}>
      {/* Top bar */}
      <div className="grid shrink-0 grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_auto] sm:gap-3 rounded-[18px] border border-line bg-card px-3 py-2.5 shadow-card lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/account/websites" aria-label="Back to your websites" title="Back to your websites" className="flex size-10 shrink-0 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand">
            <Ico name="back" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="m-0 truncate text-[16px] font-extrabold tracking-[-0.01em]">{site.title}</h1>
              <span className={cn("hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold sm:inline-flex", live ? "bg-brand-50 text-brand-500" : "bg-amber-400/20 text-amber-600")}>
                <span className={cn("size-1.5 rounded-full", live ? "bg-brand-500" : "bg-amber-500")} />
                {site.publishedAt ? (site.hasUnpublishedChanges ? "Unpublished changes" : "Live") : "Draft"}
              </span>
            </div>
            <p className="m-0 truncate text-[12px] text-muted">{site.name ? `${site.name}.rezlify.com` : "No address yet. Add one under Business details to publish."}</p>
          </div>
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <div className="inline-flex rounded-[12px] bg-sand p-1" role="group" aria-label="Screen size">
            {(Object.keys(DEVICE_WIDTHS) as Device[]).map((d) => (
              <button key={d} type="button" aria-pressed={device === d} aria-label={d} title={d.charAt(0).toUpperCase() + d.slice(1)} onClick={() => setDevice(d)} className={cn("flex h-9 w-11 items-center justify-center rounded-[9px]", device === d ? "bg-card text-brand-500 shadow-sm" : "text-muted hover:text-ink")}>
                <Ico name={d} />
              </button>
            ))}
          </div>
          <span className="text-[13px] tabular-nums text-muted">{DEVICE_WIDTHS[device]} <span className="text-subtle">px</span></span>
        </div>

        {/* On a phone the tools get their own row, so they never cover the back button. */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <div className="mr-auto inline-flex rounded-[12px] bg-sand p-1 sm:mr-0" role="group" aria-label="Undo and redo">
            <button type="button" disabled={busy || history.undo === 0} onClick={() => stepHistory("undo")} aria-label="Undo" title="Undo (Ctrl+Z)" className="flex size-9 items-center justify-center rounded-[9px] text-ink hover:bg-card disabled:opacity-35 disabled:hover:bg-transparent">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></svg>
            </button>
            <button type="button" disabled={busy || history.redo === 0} onClick={() => stepHistory("redo")} aria-label="Redo" title="Redo (Ctrl+Shift+Z)" className="flex size-9 items-center justify-center rounded-[9px] text-ink hover:bg-card disabled:opacity-35 disabled:hover:bg-transparent">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></svg>
            </button>
          </div>
          <button type="button" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch the builder to light mode" : "Switch the builder to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"} className="flex size-10 items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand">
            <Ico name={theme === "dark" ? "sun" : "moon"} />
          </button>
          <details className="relative">
            <summary aria-label="Manage" title="Manage" className="relative flex size-10 cursor-pointer list-none items-center justify-center rounded-[12px] border border-line-strong text-ink hover:bg-sand [&::-webkit-details-marker]:hidden">
              <Ico name="manage" />
              {site.newEnquiries > 0 && <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-bold leading-5 text-white" aria-label={`${site.newEnquiries} new enquiries`}>{site.newEnquiries}</span>}
            </summary>
            <ul className="absolute right-0 z-30 m-0 mt-1.5 w-52 list-none rounded-[14px] border border-line bg-card p-1.5 shadow-lift">
              {MANAGE.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="flex items-center justify-between rounded-[8px] px-3 py-2 text-sm font-semibold hover:bg-sand">
                    {label}
                    {label === "Enquiries" && site.newEnquiries > 0 && <span className="rounded-full bg-amber-500 px-1.5 text-[12px] font-bold text-white">{site.newEnquiries}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
          {aiFill && (
            <button type="button" onClick={() => setAiOpen(!aiOpen)} aria-pressed={aiOpen} aria-label="Fill in with AI" title="Fill in with AI" className={cn("flex h-10 items-center gap-2 rounded-[12px] px-3 text-sm font-semibold", aiOpen ? "bg-brand-500 text-white" : "bg-brand-50 text-brand-500 hover:bg-brand-100")}>
              <Ico name="sparkle" />
              <span className="hidden xl:inline">Fill with AI</span>
            </button>
          )}
          <SharePreview />
          <button type="button" disabled={busy || (!!site.publishedAt && !site.hasUnpublishedChanges)} onClick={() => { endEditing(); setChecking(true); }} className="inline-flex h-10 items-center rounded-[12px] bg-gradient-to-r from-brand-500 to-brand-400 px-4 text-sm font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-50 sm:px-5">
            Publish{site.publishedAt ? <span className="hidden sm:inline">&nbsp;changes</span> : null}
          </button>
        </div>
      </div>

      {checking && (
        <PublishCheck
          site={site}
          busy={busy}
          onClose={() => setChecking(false)}
          onPublish={publish}
          onHide={(ids) => void run(async () => {
            let last: Awaited<ReturnType<typeof saveSection>> | undefined;
            for (const id of ids) last = await saveSection(id, { is_visible: false });
            return last!;
          }, "Hidden. You can show it again from the page list.")}
          onFix={(issue) => {
            setChecking(false);
            const place = issue.place;
            if (place.area === "menu" || place.area === "footer") return void barTap(place.area);
            setPageId(place.pageId);
            setSelectedId(place.sectionId);
            setView("settings");
          }}
        />
      )}

      {paying && (
        <PublishDialog
          siteId={site.id}
          address={site.name}
          title={site.title}
          onClose={() => setPaying(false)}
          onPaid={() => {
            setPaying(false);
            void run(publishSite, "Paid. Your website is live.");
          }}
        />
      )}

      {aiOpen && aiFill && (
        <div className="max-h-[45dvh] shrink-0 overflow-y-auto">
          <AiFillPanel busy={busy} onClose={() => setAiOpen(false)} onFill={(description) => run(() => aiFillSite(description))} />
        </div>
      )}

      {notice && (
        <p role="status" className="fixed bottom-5 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white shadow-lift">
          {notice}
        </p>
      )}

      {/* One column at a time on small screens */}
      <div className="flex shrink-0 gap-1 rounded-[12px] bg-card p-1 lg:hidden" role="tablist" aria-label="Builder view">
        {([["pages", "Pages"], ["preview", "Preview"], ["settings", "Settings"]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => setView(key)} className={cn("h-9 flex-1 rounded-[9px] text-sm font-semibold", view === key ? "bg-card shadow-sm" : "text-muted")}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] gap-3 lg:grid-cols-[300px_minmax(0,1fr)_360px]">
        <div className={cn("min-h-0 space-y-3 overflow-y-auto lg:block", view !== "pages" && "hidden")}>
          <SetupChecklist
            compact
            progress={progress}
            onJump={(t) => {
              setPageId(t.pageId);
              setSelectedId(t.sectionId);
              setView("settings");
            }}
          />
          <PagesPanel
            pages={site.pages}
            page={page}
            template={site.templateKey}
            selectedId={selected?.id ?? null}
            busy={busy}
            readyShop={readyShop}
            onPage={choosePage}
            onSelect={select}
            onMovePage={movePage}
            onPageChange={(id, input, done) => void run(() => savePage(id, input), done)}
            onRemovePage={(p) => window.confirm(`Remove the page "${p.title}" and everything on it?`) && void run(() => deletePage(p.id).then((s) => { setPageId(null); setSelectedId(null); return s; }), "Page removed.")}
            onAddPage={(title) => run(() => addPage(title).then((r) => { setPageId(r.created); setSelectedId(null); return r; }))}
            onMoveSection={moveSection}
            onReorderSections={reorderSections}
            onToggleSection={(s) => void run(() => saveSection(s.id, { is_visible: !s.isVisible }))}
            onRemoveSection={(s) => window.confirm("Delete this section for good? Its words and photos go with it.") && void run(() => deleteSection(s.id).then((r) => { if (selectedId === s.id) setSelectedId(null); return r; }), "Section deleted.")}
            onAddSection={(type, variant, preset) => run(() => addSection(page.id, { type, variant, content: preset ?? (type === "products" && page.sections.some((x) => x.type === "products") ? { ...NEW_SECTION_CONTENT[type], filter: { by: "picked", categories: [], picked: [] } } : newContentFor(type, site.templateKey)) }))}
          />
        </div>

        <div className={cn("min-h-0 lg:block", view !== "preview" && "hidden")}>
          <PreviewPane version={version} src={`/site-preview/${page.slug}`} device={device} onDevice={setDevice} selectedId={selected?.id ?? null} onSelectSection={pick} onEditText={editWords} onBar={barTap} wordsOf={(id) => { const s = page.sections.find((x) => x.id === id); return s ? wordsOf(s.content) : null; }} address={site.name ? `${site.name}.rezlify.com${page.key === "home" ? "" : "/" + page.slug}` : undefined} />
        </div>

        <div ref={editorBox} className={cn("min-h-0 overflow-y-auto lg:block", view !== "settings" && "hidden")}>
          {selected ? (
            <SectionEditor
              key={selected.id}
              section={selected}
              template={site.templateKey}
              siteId={site.id}
              busy={busy}
              pages={site.pages.map((p) => ({ slug: p.slug, title: p.title }))}
              home={page.key === "home"}
              menuCustom={!!site.nav?.items?.length}
              onMenu={() => barTap("menu")}
              onChange={(input) => run(() => saveSection(selected.id, input))}
              onUnlink={() => void run(() => unlinkSection(selected.id), "This one is now separate from the others.")}
              onRemove={() => window.confirm("Remove this section? Its words and photos go with it. You can hide it instead.") && void run(() => deleteSection(selected.id).then((s) => { setSelectedId(null); return s; }), "Section removed.")}
              onClose={() => setSelectedId(null)}
            />
          ) : (
            <SiteSettings
              site={site}
              focus={focusGroup}
              busy={busy}
              onSave={(input, done) => run(() => saveSite(input), done)}
              onLogo={async (url, spec, favicon) => {
                await run(() => saveSite({ logo_path: url, logo_spec: url ? spec ?? null : null, ...(favicon ? { favicon_path: favicon } : {}) }), url ? "Logo saved." : "Logo removed.");
                if (!succeeded.current) throw new Error("Your logo could not be saved. Please try again.");
              }}
              onFavicon={(url) => run(() => saveSite({ favicon_path: url }), url ? "Browser icon saved." : "Your logo is the browser icon again.")}
              onSaveSocial={(links) => run(() => saveSocial(links), "Saved.")}
              onSwitch={async (key) => {
                // Their words come with them; if starter [brackets] remain in the new design, offer AI to write those.
                await run(() => switchDesign(key));
                if (succeeded.current && latest.current) {
                  setPageId(null);
                  setSelectedId(null);
                  if (aiFill && siteProgress(latest.current).placeholders > 0) setAiOpen(true);
                }
              }}
              onUndo={() => run(() => undoDesign()).then(() => { setPageId(null); setSelectedId(null); })}
            />
          )}
        </div>
      </div>
    </div>
  );
}
