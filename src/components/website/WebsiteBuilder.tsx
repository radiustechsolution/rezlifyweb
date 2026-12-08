"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFeature } from "@/lib/features-client";
import { siteProgress } from "@/lib/site-checklist";
import { useSessionStatus } from "@/lib/session";
import {
  addPage,
  addSection,
  aiFillSite,
  deletePage,
  deleteSection,
  fetchMySite,
  NEW_SECTION_CONTENT,
  orderPages,
  orderSections,
  publishSite,
  saveSection,
  saveSite,
  saveSocial,
  savePage,
  switchDesign,
  undoDesign,
  type MySite,
} from "@/lib/site-builder";
import { cn } from "@/lib/utils";
import { AiFillPanel } from "./AiFillPanel";
import { PagesPanel } from "./builder/PagesPanel";
import { PreviewPane, type Device } from "./builder/PreviewPane";
import { Ico } from "./builder/icons";
import { SectionEditor } from "./builder/SectionEditor";
import { SiteSettings } from "./builder/SiteSettings";
import { SetupChecklist } from "./SetupChecklist";
import { StartWebsite } from "./StartWebsite";

type View = "pages" | "preview" | "settings";
const MANAGE = [
  ["Orders", "/account/website/orders"],
  ["Enquiries", "/account/website/enquiries"],
  ["Earnings", "/account/website/earnings"],
  ["Products", "/account/website/products"],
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

  if (error) return <p className="p-6 text-center text-sm text-muted">{error}</p>;
  if (site === undefined) return <p className="p-6 text-sm text-muted">Loading…</p>;
  if (site === null)
    return (
      <div className="h-dvh overflow-y-auto bg-paper">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <Link href="/account/business" className="text-sm font-semibold text-muted hover:text-ink">← Your business</Link>
          <div className="mt-4">
            <StartWebsite defaultTitle="" onStarted={(s, note) => {
              setSite(s);
              if (note) flash(note);
            }} />
          </div>
        </div>
      </div>
    );

  const page = site.pages.find((p) => p.id === pageId) ?? site.pages[0];
  const selected = page.sections.find((s) => s.id === selectedId) ?? null;
  const progress = siteProgress(site);
  const readyShop = site.productCount > 0 ? site.pages.find((p) => !p.isVisible && p.sections.some((s) => s.type === "products")) : undefined;

  function choosePage(id: number) {
    setPageId(id);
    setSelectedId(null);
  }

  function select(id: number) {
    setSelectedId(id);
    setView("settings");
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

  function publish() {
    if (progress.placeholders > 0 && !window.confirm(`${progress.placeholders} ${progress.placeholders === 1 ? "piece of text still has" : "pieces of text still have"} [brackets] in it, and visitors would see them. Publish anyway?`)) return;
    void run(publishSite);
  }

  return (
    <div className="flex h-dvh flex-col gap-2 overflow-hidden bg-sand p-2 sm:gap-3 sm:p-3">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0 rounded-[18px] bg-ink px-4 py-3 text-white shadow-card">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/account/business" aria-label="Back to your business" className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-white/10 text-white hover:bg-white/20">
            <span aria-hidden="true">←</span>
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="m-0 truncate text-lg font-extrabold tracking-[-0.02em] sm:text-xl">{site.title}</h1>
              <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", site.publishedAt && !site.hasUnpublishedChanges ? "bg-brand-400/25 text-brand-100" : "bg-amber-400/20 text-amber-400")}>
                <span className={cn("size-1.5 rounded-full", site.publishedAt && !site.hasUnpublishedChanges ? "bg-brand-300" : "bg-amber-400")} />
                {site.publishedAt ? (site.hasUnpublishedChanges ? "Unpublished changes" : "Live") : "Draft"}
              </span>
            </div>
            <p className="m-0 mt-0.5 truncate text-[13px] text-white/60">{site.name ? `${site.name}.rezlify.com` : "No address yet. Add one under Business details to publish."}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <details className="group relative">
            <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded-[10px] bg-white/10 px-4 text-sm font-semibold hover:bg-white/20 [&::-webkit-details-marker]:hidden">
              <Ico name="manage" className="size-4" />
              Manage
              {site.newEnquiries > 0 && <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[12px] font-bold leading-5 text-white" aria-label={`${site.newEnquiries} new enquiries`}>{site.newEnquiries}</span>}
            </summary>
            <ul className="absolute right-0 z-30 m-0 mt-1.5 w-52 list-none rounded-[14px] border border-line bg-card p-1.5 text-ink shadow-lift">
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
            <button type="button" onClick={() => setAiOpen(!aiOpen)} aria-pressed={aiOpen} className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-gradient-to-r from-brand-400 to-brand-300 px-4 text-sm font-semibold text-white hover:opacity-90">
              <Ico name="sparkle" className="size-4" />
              Fill in with AI
            </button>
          )}
          <button type="button" disabled={busy || (!!site.publishedAt && !site.hasUnpublishedChanges)} onClick={publish} className="inline-flex h-10 items-center rounded-[10px] bg-amber-400 px-5 text-sm font-bold text-ink hover:bg-amber-500 disabled:opacity-50">
            {site.publishedAt ? "Publish changes" : "Publish website"}
          </button>
        </div>
      </div>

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
      <div className="flex shrink-0 gap-1 rounded-[12px] bg-white p-1 lg:hidden" role="tablist" aria-label="Builder view">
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
            onToggleSection={(s) => void run(() => saveSection(s.id, { is_visible: !s.isVisible }))}
            onAddSection={(type, variant) => run(() => addSection(page.id, { type, variant, content: NEW_SECTION_CONTENT[type] }))}
          />
        </div>

        <div className={cn("min-h-0 lg:block", view !== "preview" && "hidden")}>
          <PreviewPane key={`${version}-${page.slug}`} src={`/site-preview/${page.slug}`} device={device} onDevice={setDevice} address={site.name ? `${site.name}.rezlify.com${page.key === "home" ? "" : "/" + page.slug}` : undefined} />
        </div>

        <div className={cn("min-h-0 overflow-y-auto lg:block", view !== "settings" && "hidden")}>
          {selected ? (
            <SectionEditor
              key={selected.id}
              section={selected}
              template={site.templateKey}
              busy={busy}
              onChange={(input) => run(() => saveSection(selected.id, input))}
              onRemove={() => window.confirm("Remove this section? Its words and photos go with it. You can hide it instead.") && void run(() => deleteSection(selected.id).then((s) => { setSelectedId(null); return s; }), "Section removed.")}
              onClose={() => setSelectedId(null)}
            />
          ) : (
            <SiteSettings
              site={site}
              busy={busy}
              onSave={(input, done) => run(() => saveSite(input), done)}
              onSaveSocial={(links) => run(() => saveSocial(links), "Saved.")}
              onSwitch={async (key) => {
                // The new design starts with starter words, so offer AI to write them.
                await run(() => switchDesign(key));
                if (succeeded.current) {
                  setPageId(null);
                  setSelectedId(null);
                  if (aiFill) setAiOpen(true);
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
