"use client";

import { useEffect, useRef, useState } from "react";
import { PortfolioError, saveProject, type PortfolioProject } from "@/lib/portfolio";
import { findTrade, tradeGroups } from "@/lib/trades";
import { cn } from "@/lib/utils";

type Item = { kind: "kept"; id: number; url: string } | { kind: "new"; key: string; file: File; url: string };
type Errors = Partial<Record<string, string>>;

const MAX_MB = 10;

const field =
  "w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const label = "mb-1.5 flex items-baseline justify-between text-sm font-semibold text-ink";

/** This month as YYYY-MM (the latest a project can be from). */
function thisMonth(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit" }).format(new Date()).slice(0, 7);
}

/**
 * Add or edit a project: photos first (the first is the cover), then the title, the trade,
 * when it was done, a link, and a short story. A sheet on phones, a window on computers.
 */
export function ProjectEditor({
  project,
  maxPhotos,
  myTrades,
  onClose,
  onSaved,
}: {
  project: PortfolioProject | null;
  maxPhotos: number;
  myTrades: string[];
  onClose: () => void;
  onSaved: (p: PortfolioProject) => void;
}) {
  const [items, setItems] = useState<Item[]>(() => (project?.photos ?? []).map((p) => ({ kind: "kept", id: p.id, url: p.url })));
  const [title, setTitle] = useState(project?.title ?? "");
  const [trade, setTrade] = useState(project?.trade?.slug ?? myTrades[0] ?? "");
  const [month, setMonth] = useState(project?.completedOn ?? "");
  const [link, setLink] = useState(project?.link ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hasKept = items.some((i) => i.kind === "kept");

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) onClose();
    }
    document.addEventListener("keydown", key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
    };
  }, [busy, onClose]);

  // Free the previews we made when the editor closes.
  useEffect(
    () => () => {
      items.forEach((i) => i.kind === "new" && URL.revokeObjectURL(i.url));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  function add(list: FileList | null) {
    const files = Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));
    const tooBig = files.some((f) => f.size > MAX_MB * 1024 * 1024);
    const fits = files.filter((f) => f.size <= MAX_MB * 1024 * 1024).slice(0, maxPhotos - items.length);
    setItems((l) => [...l, ...fits.map((file) => ({ kind: "new" as const, key: `${file.name}-${Math.random().toString(36).slice(2)}`, file, url: URL.createObjectURL(file) }))]);
    setErrors((e) => ({ ...e, photos: tooBig ? `Photos must be ${MAX_MB}MB or smaller.` : undefined }));
    if (input.current) input.current.value = "";
  }

  function remove(i: number) {
    setItems((l) => {
      const it = l[i];
      if (it?.kind === "new") URL.revokeObjectURL(it.url);
      return l.filter((_, n) => n !== i);
    });
  }

  // Photos you keep go first, then new ones; a new photo can only be the cover when there are no old ones.
  const canCover = (i: number) => i > 0 && (items[i].kind === "kept" || !hasKept);

  function makeCover(i: number) {
    setItems((l) => [l[i], ...l.filter((_, n) => n !== i)]);
  }

  function check(): Errors {
    const e: Errors = {};
    if (!items.length) e.photos = "Add at least one photo of the work.";
    if (title.trim().length < 3) e.title = 'Give it a title, e.g. "Wedding agbada set" or "School website".';
    if (link.trim() && !/^https?:\/\/\S+\.\S+/.test(link.trim())) e.link = "Enter a full link starting with https://";
    return e;
  }

  async function save() {
    const e = check();
    setErrors(e);
    if (Object.keys(e).length) return;

    const form = new FormData();
    form.set("title", title.trim());
    if (description.trim()) form.set("description", description.trim());
    if (trade) form.set("trade", trade);
    if (month) form.set("completed_on", month);
    if (link.trim()) form.set("link", link.trim());
    items.forEach((it) => (it.kind === "kept" ? form.append("keep[]", String(it.id)) : form.append("photos[]", it.file)));

    setBusy(true);
    try {
      onSaved(await saveProject(form, project?.id));
    } catch (err) {
      if (err instanceof PortfolioError && Object.keys(err.errors).length) {
        const next: Errors = {};
        for (const [k, v] of Object.entries(err.errors)) next[k.startsWith("photos") ? "photos" : k === "completed_on" ? "month" : k] = v[0];
        setErrors(next);
      } else {
        setErrors({ form: err instanceof Error ? err.message : "We couldn't save it. Please try again." });
      }
    } finally {
      setBusy(false);
    }
  }

  const mine = myTrades.map((s) => findTrade(s)).filter((t) => t !== null);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={() => !busy && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[24px] bg-card shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 id="editor-title" className="text-lg font-extrabold">
              {project ? "Edit project" : "Add a project"}
            </h2>
            <p className="text-xs text-muted">Your best work, the way customers will see it.</p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Photos */}
          <div>
            <p className={label}>
              <span>Photos</span>
              <span className="text-xs font-normal text-muted">
                {items.length}/{maxPhotos} · the first is the cover
              </span>
            </p>
            <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => add(e.target.files)} />
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {items.map((it, i) => (
                <div key={it.kind === "kept" ? `k${it.id}` : it.key} className={cn("group relative aspect-square overflow-hidden rounded-2xl bg-sand", i === 0 && "ring-2 ring-ink ring-offset-2 ring-offset-card")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.url} alt="" className="h-full w-full object-cover" />
                  {i === 0 ? <span className="absolute left-1.5 top-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Cover</span> : null}
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    aria-label="Remove photo"
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink/70 text-white hover:bg-ink"
                  >
                    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                  </button>
                  {canCover(i) ? (
                    <button
                      type="button"
                      onClick={() => makeCover(i)}
                      className="absolute inset-x-1.5 bottom-1.5 rounded-lg bg-white/90 py-1 text-[11px] font-semibold text-ink opacity-100 shadow-sm transition-opacity sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      Make cover
                    </button>
                  ) : null}
                </div>
              ))}
              {items.length < maxPhotos ? (
                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-line-strong bg-paper text-xs font-semibold text-ink-3 transition-colors hover:border-ink/30 hover:text-ink"
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <circle cx="12" cy="12" r="3.2" />
                    <path d="M8 5l1.5-2h5L16 5" />
                  </svg>
                  {items.length ? "Add more" : "Add photos"}
                </button>
              ) : null}
            </div>
            {errors.photos ? <p className="mt-1.5 text-xs font-medium text-danger-600">{errors.photos}</p> : null}
          </div>

          {/* Title */}
          <div>
            <label htmlFor="pf-title" className={label}>
              <span>Title</span>
              <span className="text-xs font-normal text-muted">{title.length}/80</span>
            </label>
            <input
              id="pf-title"
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Wedding agbada set, School website, Bakery logo"
              className={cn(field, "h-12")}
            />
            {errors.title ? <p className="mt-1.5 text-xs font-medium text-danger-600">{errors.title}</p> : null}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* Trade */}
            <div>
              <label htmlFor="pf-trade" className={label}>
                <span>Type of work</span>
              </label>
              <select id="pf-trade" value={trade} onChange={(e) => setTrade(e.target.value)} className={cn(field, "h-12")}>
                <option value="">Not set</option>
                {mine.length ? (
                  <optgroup label="Your trades">
                    {mine.map((t) => (
                      <option key={`mine-${t.slug}`} value={t.slug}>
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {tradeGroups.map((g) => (
                  <optgroup key={g.slug} label={g.name}>
                    {g.trades
                      .filter((t) => !myTrades.includes(t.slug))
                      .map((t) => (
                        <option key={t.slug} value={t.slug}>
                          {t.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* When */}
            <div>
              <label htmlFor="pf-month" className={label}>
                <span>When</span>
                <span className="text-xs font-normal text-muted">optional</span>
              </label>
              <input id="pf-month" type="month" value={month} max={thisMonth()} onChange={(e) => setMonth(e.target.value)} className={cn(field, "h-12")} />
              {errors.month ? <p className="mt-1.5 text-xs font-medium text-danger-600">{errors.month}</p> : null}
            </div>
          </div>

          {/* Story */}
          <div>
            <label htmlFor="pf-desc" className={label}>
              <span>What you did</span>
              <span className="text-xs font-normal text-muted">{description.length}/600</span>
            </label>
            <textarea
              id="pf-desc"
              rows={4}
              value={description}
              maxLength={600}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. The groom wanted a cream agbada with gold embroidery for him and 6 groomsmen, ready in 2 weeks. Hand-finished neck and sleeves."
              className={cn(field, "resize-y py-3 leading-relaxed")}
            />
          </div>

          {/* Link */}
          <div>
            <label htmlFor="pf-link" className={label}>
              <span>Link</span>
              <span className="text-xs font-normal text-muted">optional · Instagram, YouTube, Behance, GitHub, a website</span>
            </label>
            <input
              id="pf-link"
              type="url"
              inputMode="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://"
              className={cn(field, "h-12")}
            />
            {errors.link ? <p className="mt-1.5 text-xs font-medium text-danger-600">{errors.link}</p> : null}
          </div>

          {errors.form ? (
            <p role="alert" className="rounded-xl bg-danger-50 px-3.5 py-2.5 text-sm font-medium text-danger-600">
              {errors.form}
            </p>
          ) : null}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          <button type="button" onClick={onClose} disabled={busy} className="inline-flex h-11 items-center rounded-[10px] px-4 text-sm font-semibold text-muted hover:text-ink">
            Cancel
          </button>
          <button type="button" onClick={() => void save()} disabled={busy} className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-ink px-6 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-60">
            {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden /> : null}
            {busy ? "Saving…" : project ? "Save changes" : "Add to portfolio"}
          </button>
        </footer>
      </div>
    </div>
  );
}
