"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { TradeIcon } from "@/components/artisans/TradeIcon";
import { naira } from "@/lib/bookings";
import {
  changesLabel,
  days,
  deletePackage,
  fetchMyPackages,
  orderPackages,
  PackageError,
  savePackage,
  type MyPackages,
  type ServicePackage,
} from "@/lib/packages";
import { useSessionStatus } from "@/lib/session";
import { cn } from "@/lib/utils";

const field = "w-full rounded-[12px] border border-line-strong bg-card px-3.5 text-[15px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";

/** The owner's packages: add, edit, hide, remove and put in order. */
export function PackageManager() {
  const session = useSessionStatus();
  const [data, setData] = useState<MyPackages | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<ServicePackage | "new" | null>(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await fetchMyPackages());
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't load your packages.");
    }
  }, []);

  useEffect(() => {
    if (session === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/packages")}`);
    if (session === "authenticated") void load();
  }, [session, load]);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
  }

  async function move(index: number, by: -1 | 1) {
    if (!data) return;
    const list = [...data.data];
    const [item] = list.splice(index, 1);
    list.splice(index + by, 0, item);
    setData({ ...data, data: list });
    try {
      const res = await orderPackages(list.map((p) => p.id));
      setData((d) => (d ? { ...d, data: res.data } : d));
    } catch {
      void load();
    }
  }

  async function toggle(p: ServicePackage) {
    try {
      const res = await savePackage(
        { trade: p.trade.slug, title: p.title, description: p.description, includes: p.includes, price: p.price, delivery_days: p.deliveryDays, revisions: p.revisions, active: !p.active },
        p.id,
      );
      setData((d) => (d ? { ...d, data: d.data.map((x) => (x.id === p.id ? res.data : x)) } : d));
      flash(res.data.active ? "Showing on your page." : "Hidden from your page.");
    } catch (e) {
      flash(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  async function remove(p: ServicePackage) {
    if (!window.confirm(`Remove "${p.title}"? Orders already placed aren't affected.`)) return;
    try {
      await deletePackage(p.id);
      setData((d) => (d ? { ...d, data: d.data.filter((x) => x.id !== p.id) } : d));
      flash("Package removed.");
    } catch (e) {
      flash(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="text-sm text-muted">{error}</p>
        <Link href="/account/business" className="mt-4 inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          Your business
        </Link>
      </div>
    );
  }
  if (!data) return <p className="text-sm text-muted">Loading…</p>;

  const full = data.data.length >= data.max;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/account/business" className="text-sm font-semibold text-muted hover:text-ink">
        ← Your business
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Packages</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Ready-made offers at a fixed price. Customers order and pay straight away, with no waiting for a quote. Your days start when they pay.
          </p>
        </div>
        {data.canSell ? (
          <button
            type="button"
            disabled={full}
            onClick={() => setEditing("new")}
            className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50"
            title={full ? `You can have up to ${data.max} packages` : undefined}
          >
            + Add a package
          </button>
        ) : null}
      </div>

      {notice ? <p className="mt-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm font-medium text-brand-700">{notice}</p> : null}

      {!data.canSell ? (
        <div className="mt-6 rounded-[20px] border border-line bg-card p-6">
          <p className="font-bold">Packages aren&apos;t available for your business yet</p>
          <p className="mt-1 text-sm text-muted">{data.whyNot}</p>
          <Link href="/account/business/services" className="mt-4 inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-card px-5 text-sm font-semibold hover:bg-sand">
            Your services
          </Link>
        </div>
      ) : data.data.length === 0 ? (
        <div className="mt-6 rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center">
          <p className="font-bold">No packages yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Start with your most popular job, e.g. &quot;Logo starter: ₦25,000, 3 days, 2 changes&quot; or &quot;30-second AI ad: ₦15,000, 2 days&quot;.
          </p>
          <button type="button" onClick={() => setEditing("new")} className="mt-4 inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
            Add your first package
          </button>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {data.data.map((p, i) => (
            <li key={p.id} className={cn("rounded-[20px] border bg-card p-4 sm:p-5", p.active ? "border-line" : "border-dashed border-line-strong opacity-75")}>
              <div className="flex items-start gap-3">
                <TradeIcon trade={p.trade.slug} group={p.trade.group ?? ""} size="sm" className="!h-9 !w-9" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-extrabold">{p.title}</p>
                    {!p.active ? <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-bold text-muted">Hidden</span> : null}
                  </div>
                  <p className="text-sm text-muted">
                    {naira(p.price)} · {days(p.deliveryDays)} · {changesLabel(p.revisions).toLowerCase()} · {p.trade.name}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-sm text-ink-3">{p.description}</p>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button type="button" disabled={i === 0} onClick={() => void move(i, -1)} aria-label="Move up" className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-sand hover:text-ink disabled:opacity-30">
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={i === data.data.length - 1}
                    onClick={() => void move(i, 1)}
                    aria-label="Move down"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-sand hover:text-ink disabled:opacity-30"
                  >
                    ↓
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3 text-sm">
                <button type="button" onClick={() => setEditing(p)} className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-4 font-semibold hover:bg-sand">
                  Edit
                </button>
                <button type="button" onClick={() => void toggle(p)} className="inline-flex h-9 items-center rounded-[10px] px-3 font-semibold text-ink-3 hover:text-ink">
                  {p.active ? "Hide" : "Show"}
                </button>
                <button type="button" onClick={() => void remove(p)} className="inline-flex h-9 items-center rounded-[10px] px-3 font-semibold text-danger-600 hover:underline">
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <PackageEditor
          pkg={editing === "new" ? null : editing}
          trades={data.trades}
          minPrice={data.minPrice}
          onClose={() => setEditing(null)}
          onSaved={(p, message) => {
            setData((d) => (d ? { ...d, data: d.data.some((x) => x.id === p.id) ? d.data.map((x) => (x.id === p.id ? p : x)) : [...d.data, p] } : d));
            setEditing(null);
            flash(message);
          }}
        />
      ) : null}
    </div>
  );
}

function PackageEditor({
  pkg,
  trades,
  minPrice,
  onClose,
  onSaved,
}: {
  pkg: ServicePackage | null;
  trades: { slug: string; name: string }[];
  minPrice: number;
  onClose: () => void;
  onSaved: (p: ServicePackage, message: string) => void;
}) {
  const [trade, setTrade] = useState(pkg?.trade.slug ?? trades[0]?.slug ?? "");
  const [title, setTitle] = useState(pkg?.title ?? "");
  const [description, setDescription] = useState(pkg?.description ?? "");
  const [includes, setIncludes] = useState<string[]>(pkg?.includes.length ? [...pkg.includes] : [""]);
  const [price, setPrice] = useState(pkg ? String(pkg.price) : "");
  const [dayCount, setDayCount] = useState(pkg ? String(pkg.deliveryDays) : "3");
  const [revisions, setRevisions] = useState(pkg ? String(pkg.revisions) : "2");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", key);
    };
  }, [busy, onClose]);

  async function save() {
    setBusy(true);
    setErrors({});
    try {
      const res = await savePackage(
        {
          trade,
          title: title.trim(),
          description: description.trim(),
          includes: includes.map((i) => i.trim()).filter(Boolean),
          price: Number(price) || 0,
          delivery_days: Number(dayCount) || 0,
          revisions: Number(revisions) || 0,
          ...(pkg ? { active: pkg.active ?? true } : {}),
        },
        pkg?.id,
      );
      onSaved(res.data, res.message);
    } catch (e) {
      if (e instanceof PackageError && Object.keys(e.errors).length) {
        const next: Record<string, string> = {};
        for (const [k, v] of Object.entries(e.errors)) next[k.split(".")[0]] = v[0];
        setErrors(next);
      } else {
        setErrors({ form: e instanceof Error ? e.message : "Something went wrong." });
      }
      setBusy(false);
    }
  }

  const err = (k: string) => (errors[k] ? <p className="mt-1.5 text-xs font-medium text-danger-600">{errors[k]}</p> : null);
  const label = "mb-1.5 block text-sm font-semibold";

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={() => !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="pkg-title" className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[24px] bg-card shadow-[0_30px_80px_-20px_rgb(0_0_0/0.45)] sm:rounded-[24px]" onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="pkg-title" className="text-lg font-extrabold">
            {pkg ? "Edit package" : "New package"}
          </h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-sand hover:text-ink">
            ×
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {trades.length > 1 ? (
            <div>
              <label htmlFor="pkg-trade" className={label}>
                Service
              </label>
              <select id="pkg-trade" value={trade} onChange={(e) => setTrade(e.target.value)} className={cn(field, "h-12")}>
                {trades.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
              {err("trade")}
            </div>
          ) : null}

          <div>
            <label htmlFor="pkg-name" className={label}>
              Name
            </label>
            <input id="pkg-name" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Logo starter" className={cn(field, "h-12")} />
            {err("title")}
          </div>

          <div>
            <label htmlFor="pkg-desc" className={label}>
              What the customer gets
            </label>
            <textarea
              id="pkg-desc"
              rows={3}
              value={description}
              maxLength={1200}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. A simple, modern logo for your small business, ready for print and social media."
              className={cn(field, "py-3")}
            />
            {err("description")}
          </div>

          <div>
            <p className={label}>What&apos;s included</p>
            <div className="space-y-2">
              {includes.map((v, n) => (
                <div key={n} className="flex items-center gap-2">
                  <input
                    value={v}
                    maxLength={100}
                    onChange={(e) => setIncludes((list) => list.map((x, i) => (i === n ? e.target.value : x)))}
                    placeholder={n === 0 ? "e.g. 2 logo ideas to choose from" : "e.g. PNG and SVG files"}
                    aria-label={`Included item ${n + 1}`}
                    className={cn(field, "h-11 min-w-0 flex-1")}
                  />
                  {includes.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => setIncludes((list) => list.filter((_, i) => i !== n))}
                      aria-label="Remove"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg text-muted hover:bg-sand hover:text-ink"
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            {includes.length < 8 ? (
              <button type="button" onClick={() => setIncludes((list) => [...list, ""])} className="mt-2 text-sm font-semibold text-brand-700 hover:underline">
                + Add another
              </button>
            ) : null}
            {err("includes")}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pkg-price" className={label}>
                Price
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">₦</span>
                <input
                  id="pkg-price"
                  inputMode="numeric"
                  value={price}
                  onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, "").slice(0, 9))}
                  placeholder="25000"
                  className={cn(field, "h-12 pl-8 tabular-nums")}
                />
              </div>
              {err("price") ?? <p className="mt-1 text-xs text-muted">At least {naira(minPrice)}</p>}
            </div>
            <div>
              <label htmlFor="pkg-days" className={label}>
                Ready in (days)
              </label>
              <input
                id="pkg-days"
                inputMode="numeric"
                value={dayCount}
                onChange={(e) => setDayCount(e.target.value.replace(/[^\d]/g, "").slice(0, 2))}
                className={cn(field, "h-12 tabular-nums")}
              />
              {err("delivery_days")}
            </div>
            <div>
              <label htmlFor="pkg-rev" className={label}>
                Changes
              </label>
              <select id="pkg-rev" value={revisions} onChange={(e) => setRevisions(e.target.value)} className={cn(field, "h-12")}>
                <option value="0">None</option>
                {[1, 2, 3, 4, 5].map((r) => (
                  <option key={r} value={r}>
                    {r} round{r === 1 ? "" : "s"}
                  </option>
                ))}
                <option value="10">Up to 10</option>
              </select>
              {err("revisions")}
            </div>
          </div>

          <p className="rounded-xl bg-sand px-3.5 py-2.5 text-xs leading-relaxed text-ink-3">
            When someone orders, this becomes their agreement with you. Rezlify&apos;s small fee comes off what you receive, as with any job.
          </p>
          {errors.form ? <p className="text-sm font-medium text-danger-600">{errors.form}</p> : null}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
          <button type="button" onClick={onClose} disabled={busy} className="inline-flex h-11 items-center rounded-[10px] px-4 text-sm font-semibold text-muted hover:text-ink">
            Cancel
          </button>
          <button type="button" onClick={() => void save()} disabled={busy} className="inline-flex h-11 items-center rounded-[10px] bg-ink px-6 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-60">
            {busy ? "Saving…" : pkg ? "Save" : "Add package"}
          </button>
        </footer>
      </div>
    </div>
  );
}
