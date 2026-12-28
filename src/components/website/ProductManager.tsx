"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSessionStatus } from "@/lib/session";
import {
  addProduct,
  addProductPhotos,
  bulkProducts,
  deleteProduct,
  fetchProducts,
  keepProductPhotos,
  MAX_PRODUCT_PHOTOS,
  removeFromSite,
  saveProduct,
  type BulkAction,
  type ProductInput,
  type ProductList,
  type ProductSort,
  type ProductStatus,
  type SiteProduct,
  type SiteUnit,
} from "@/lib/site-products";
import { cn } from "@/lib/utils";
import { BuilderLoading } from "./builder/BuilderLoading";
import { MarketSwitch } from "./MarketSwitch";
import { SizeStock } from "./SizeStock";
import { ProductChoices } from "./ProductChoices";
import { ProductPicker } from "./ProductPicker";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const PER_PAGE = 25;

type Run = (c: () => Promise<void>, done?: string) => Promise<boolean>;
type Query = { page: number; q: string; category: string; status: ProductStatus | ""; sort: ProductSort };
const FRESH: Query = { page: 1, q: "", category: "", status: "", sort: "arranged" };

/**
 * The owner's products, built for a shop with thousands: one page at a time from the server, with search, category,
 * status and sort; compact rows; tick rows for a bulk change; and one product opens in a side panel to edit.
 */
export function ProductManager() {
  const status = useSessionStatus();
  const [list, setList] = useState<ProductList | null>(null);
  const [units, setUnits] = useState<SiteUnit[]>([]);
  const [query, setQuery] = useState<Query>(FRESH);
  const [typed, setTyped] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<SiteProduct | "new" | null>(null);
  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [bulkCategory, setBulkCategory] = useState<string | null>(null);
  const ticket = useRef(0);

  const load = useCallback((q: Query) => {
    const mine = ++ticket.current;
    setLoading(true);
    fetchProducts({ page: q.page, perPage: PER_PAGE, q: q.q, category: q.category, status: q.status, sort: q.sort })
      .then((r) => {
        if (mine !== ticket.current) return;
        // A page past the end (after deleting) steps back to the last one.
        if (r.data.length === 0 && r.meta.page > 1 && r.meta.lastPage < r.meta.page) return setQuery((cur) => ({ ...cur, page: r.meta.lastPage }));
        setList(r);
        setUnits(r.units);
        setError("");
      })
      .catch((e) => mine === ticket.current && setError(e instanceof Error ? e.message : "We couldn't load your products."))
      .finally(() => mine === ticket.current && setLoading(false));
  }, []);

  useEffect(() => {
    if (status === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/website/products")}`);
    if (status === "authenticated") load(query);
  }, [status, query, load]);

  // Typing in the search box waits a moment, so it does not ask the server for every letter.
  useEffect(() => {
    const t = window.setTimeout(() => setQuery((cur) => (cur.q === typed.trim() ? cur : { ...cur, q: typed.trim(), page: 1 })), 300);
    return () => window.clearTimeout(t);
  }, [typed]);

  const flash = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
  }, []);

  /** Runs one change; failures are shown, never swallowed. Returns whether it worked. */
  const run: Run = useCallback(
    async (change, done) => {
      setBusy(true);
      try {
        await change();
        if (done) flash(done);
        return true;
      } catch (e) {
        flash(e instanceof Error ? e.message : "Something went wrong.");
        return false;
      } finally {
        setBusy(false);
      }
    },
    [flash],
  );

  const filter = (patch: Partial<Query>) => {
    setPicked(new Set());
    setQuery((cur) => ({ ...cur, ...patch, page: 1 }));
  };
  const replace = (next: SiteProduct) => {
    setList((cur) => (cur ? { ...cur, data: cur.data.map((p) => (p.id === next.id ? next : p)) } : cur));
    setEditing((cur) => (cur && cur !== "new" && cur.id === next.id ? next : cur));
  };
  const reload = () => load(query);

  if (error && !list) return <p className="text-center text-sm text-muted">{error}</p>;
  if (list === null) return <BuilderLoading label="Loading your products…" />;

  const { data: rows, meta, counts, categories } = list;
  const filtered = !!(query.q || query.category || query.status);
  const everyOnPage = rows.length > 0 && rows.every((p) => picked.has(p.id));
  const categoryNames = categories.map((c) => c.name);

  const toggle = (id: number) => setPicked((cur) => { const n = new Set(cur); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const togglePage = () => setPicked((cur) => { const n = new Set(cur); rows.forEach((p) => (everyOnPage ? n.delete(p.id) : n.add(p.id))); return n; });

  async function bulk(action: BulkAction, category?: string) {
    const ids = [...picked];
    const many = `${ids.length} ${ids.length === 1 ? "product" : "products"}`;
    if (action === "delete" && !window.confirm(`Delete ${many} everywhere? They come off all your websites and your Products list. This cannot be undone.`)) return;
    const ok = await run(async () => {
      // The API takes up to 200 at a time; more are sent in turns.
      for (let i = 0; i < ids.length; i += 200) await bulkProducts(ids.slice(i, i + 200), action, category);
    }, action === "delete" ? "Deleted." : action === "remove" ? "Removed from this website." : "Updated.");
    if (ok) {
      setPicked(new Set());
      setBulkCategory(null);
      reload();
    }
  }

  const tabs: { key: ProductStatus | ""; label: string; n: number }[] = [
    { key: "", label: "All", n: counts.all },
    { key: "visible", label: "Showing", n: counts.visible },
    { key: "hidden", label: "Hidden", n: counts.hidden },
    { key: "sold_out", label: "Sold out", n: counts.soldOut },
  ];
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.perPage + 1;
  const to = Math.min(meta.page * meta.perPage, meta.total);

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/account/website" className="text-sm font-semibold text-muted hover:text-ink">← Your website</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-muted">{counts.all.toLocaleString("en-NG")} on your website. Changes go live when you publish.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button type="button" disabled={busy || counts.all >= list.max} onClick={() => setPicking(true)} className="inline-flex h-11 flex-1 items-center justify-center whitespace-nowrap rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold hover:border-ink/40 disabled:opacity-40 sm:flex-none">Add from my products</button>
          <button type="button" disabled={busy || counts.all >= list.max} onClick={() => setEditing("new")} className="inline-flex h-11 items-center whitespace-nowrap rounded-[10px] bg-ink px-5 text-sm font-semibold text-white disabled:opacity-40">+ New product</button>
        </div>
      </div>

      {notice && <p role="status" className="mt-3 rounded-[10px] bg-ink px-4 py-2.5 text-sm font-medium text-white">{notice}</p>}

      <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Show">
        {tabs.filter((t) => t.key === "" || t.n > 0 || query.status === t.key).map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={query.status === t.key} onClick={() => filter({ status: t.key })} className={cn("h-9 rounded-full border px-3.5 text-[13px] font-semibold", query.status === t.key ? "border-ink bg-ink text-white" : "border-line-strong bg-card hover:border-ink/40")}>
            {t.label} <span className="opacity-70">{t.n.toLocaleString("en-NG")}</span>
          </button>
        ))}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={80} placeholder="Search by name or category" aria-label="Search products" className={field} />
        <select className={cn(field, "sm:w-52")} aria-label="Category" value={query.category} onChange={(e) => filter({ category: e.target.value })}>
          <option value="">All categories</option>
          {counts.noCategory > 0 && <option value="-">No category ({counts.noCategory.toLocaleString("en-NG")})</option>}
          {categories.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.count.toLocaleString("en-NG")})</option>)}
        </select>
        <select className={cn(field, "sm:w-44")} aria-label="Sort" value={query.sort} onChange={(e) => filter({ sort: e.target.value as ProductSort })}>
          <option value="arranged">My order</option>
          <option value="newest">Newest first</option>
          <option value="name">Name A–Z</option>
          <option value="price_low">Price: low to high</option>
          <option value="price_high">Price: high to low</option>
        </select>
      </div>

      {picked.size > 0 && (
        <div className="sticky top-2 z-20 mt-3 rounded-[12px] border border-line-strong bg-card p-2.5 shadow-sm" role="region" aria-label="Change the ticked products">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="px-1 text-[13px]">{picked.size.toLocaleString("en-NG")} ticked</strong>
            <button type="button" className={small} disabled={busy} onClick={() => void bulk("hide")}>Hide</button>
            <button type="button" className={small} disabled={busy} onClick={() => void bulk("show")}>Show</button>
            <button type="button" className={small} disabled={busy} onClick={() => void bulk("top")}>Move to top</button>
            <button type="button" className={small} disabled={busy} onClick={() => void bulk("feature")}>Feature</button>
            <button type="button" className={small} disabled={busy} onClick={() => setBulkCategory(bulkCategory === null ? "" : null)}>Set category</button>
            <button type="button" className={small} disabled={busy} onClick={() => void bulk("remove")}>Remove from this website</button>
            <button type="button" className={cn(small, "text-red-600")} disabled={busy} onClick={() => void bulk("delete")}>Delete everywhere</button>
            <button type="button" className="ml-auto text-[13px] font-semibold text-muted hover:text-ink" onClick={() => { setPicked(new Set()); setBulkCategory(null); }}>Clear</button>
          </div>
          {bulkCategory !== null && (
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void bulk("category", bulkCategory.trim()); }}>
              <input className={field} list="bulk-categories" maxLength={40} autoFocus value={bulkCategory} onChange={(e) => setBulkCategory(e.target.value)} placeholder="Category name (leave empty to clear it)" aria-label="Category for the ticked products" />
              <datalist id="bulk-categories">{categoryNames.map((c) => <option key={c} value={c} />)}</datalist>
              <button type="submit" disabled={busy} className="h-10 shrink-0 rounded-[10px] bg-ink px-4 text-sm font-semibold text-white disabled:opacity-40">Apply</button>
            </form>
          )}
        </div>
      )}

      <div className={cn("mt-3 overflow-hidden rounded-[14px] border border-line bg-card transition-opacity", loading && "opacity-60")} aria-busy={loading}>
        <div className="hidden items-center gap-3 border-b border-line bg-sand px-3 py-2 text-[12px] font-bold uppercase tracking-wide text-muted md:grid md:grid-cols-[28px_1fr_140px_110px_130px_64px]">
          <input type="checkbox" className="size-4" aria-label="Tick every product on this page" checked={everyOnPage} onChange={togglePage} disabled={rows.length === 0} />
          <span>Product</span><span>Category</span><span>Price</span><span>Stock</span><span />
        </div>

        {rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">
            {filtered ? (
              <>
                <p className="m-0">No product matches that.</p>
                <button type="button" className="mt-2 font-semibold text-ink underline" onClick={() => { setTyped(""); filter({ q: "", category: "", status: "" }); }}>Clear the search and filters</button>
              </>
            ) : (
              <p className="m-0">No products on this website yet. Add from your products, or make a new one.</p>
            )}
          </div>
        ) : (
          <ul className="m-0 list-none p-0">
            {rows.map((p) => (
              <li key={p.id} className={cn("grid grid-cols-[28px_1fr_auto] items-center gap-x-3 gap-y-0.5 border-b border-line px-3 py-2.5 last:border-b-0 md:grid-cols-[28px_1fr_140px_110px_130px_64px]", !p.isVisible && "bg-sand/60")}>
                <input type="checkbox" className="size-4" aria-label={`Tick ${p.name}`} checked={picked.has(p.id)} onChange={() => toggle(p.id)} />
                <button type="button" onClick={() => setEditing(p)} className="flex min-w-0 items-center gap-3 text-left">
                  {p.photos[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.photos[0].url} alt="" loading="lazy" className="size-11 shrink-0 rounded-[8px] border border-line-strong object-cover" />
                  ) : (
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-[8px] border border-dashed border-line-strong text-[10px] text-muted">Photo</span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-bold">{p.name}</span>
                    <span className="block truncate text-[12px] text-muted md:hidden">{p.category ?? "No category"} · {naira(p.priceNaira)}</span>
                  </span>
                </button>
                <span className="hidden truncate text-[13px] text-muted md:block">{p.category ?? "—"}</span>
                <span className="hidden text-[13px] font-semibold md:block">{naira(p.priceNaira)}</span>
                <span className="hidden md:block"><StockPill p={p} /></span>
                <span className="justify-self-end"><button type="button" className={small} onClick={() => setEditing(p)}>Edit</button></span>
                <span className="col-start-2 col-end-4 md:hidden"><StockPill p={p} /></span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {meta.total > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
          <span>{from.toLocaleString("en-NG")}–{to.toLocaleString("en-NG")} of {meta.total.toLocaleString("en-NG")}</span>
          {meta.lastPage > 1 && (
            <div className="flex items-center gap-1.5">
              <button type="button" className={small} disabled={loading || meta.page <= 1} onClick={() => setQuery({ ...query, page: 1 })} aria-label="First page">«</button>
              <button type="button" className={small} disabled={loading || meta.page <= 1} onClick={() => setQuery({ ...query, page: meta.page - 1 })}>Back</button>
              <span className="px-1.5 font-semibold text-ink">Page {meta.page} of {meta.lastPage.toLocaleString("en-NG")}</span>
              <button type="button" className={small} disabled={loading || meta.page >= meta.lastPage} onClick={() => setQuery({ ...query, page: meta.page + 1 })}>Next</button>
              <button type="button" className={small} disabled={loading || meta.page >= meta.lastPage} onClick={() => setQuery({ ...query, page: meta.lastPage })} aria-label="Last page">»</button>
            </div>
          )}
        </div>
      )}

      {picking && (
        <ProductPicker
          onClose={() => setPicking(false)}
          onAdded={(message) => {
            setPicking(false);
            setPicked(new Set());
            flash(message);
            reload();
          }}
        />
      )}

      {editing && (
        <Drawer title={editing === "new" ? "Add a product" : editing.name} onClose={() => setEditing(null)}>
          {editing === "new" ? (
            <ProductForm
              categories={categoryNames}
              units={units}
              busy={busy}
              submitLabel="Add product"
              onSubmit={async (input) => {
                let ok = false;
                await run(async () => {
                  const created = await addProduct(input);
                  setEditing(created);
                  reload();
                  ok = true;
                }, "Product added. Add photos next.");
                return ok;
              }}
            />
          ) : (
            <div className="space-y-4">
              <Photos product={editing} busy={busy} run={run} onChange={replace} />
              <ProductForm
                categories={categoryNames}
                key={`${editing.id}-${editing.name}-${editing.priceNaira}-${editing.isVisible}-${editing.stock}`}
                product={editing}
                units={units}
                busy={busy}
                submitLabel="Save changes"
                onSubmit={async (input) => {
                  let ok = false;
                  await run(async () => {
                    replace(await saveProduct(editing.id, input));
                    reload();
                    ok = true;
                  }, "Saved.");
                  return ok;
                }}
              />
              <SizeStock key={`sizes-${editing.id}`} product={editing} busy={busy} run={run} onChange={replace} />
              <MarketSwitch key={`market-${editing.id}`} product={editing} />
              <ProductChoices key={`choices-${editing.id}`} product={editing} busy={busy} run={run} onChange={replace} />
              <div className="space-y-2 border-t border-line pt-3">
                {(editing.websites ?? 1) > 1 && <p className="text-[12px] text-muted">This product is on {editing.websites} websites. Price, stock and other changes apply to all of them.</p>}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <button
                    type="button"
                    disabled={busy}
                    className={small}
                    onClick={() => void run(async () => {
                      await removeFromSite(editing.id);
                      setEditing(null);
                      reload();
                    }, "Removed from this website. It is still in your products.")}
                  >
                    Remove from this website
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="text-[13px] font-semibold text-red-600 hover:underline"
                    onClick={() => {
                      if (!window.confirm(`Delete “${editing.name}” everywhere? It comes off all your websites and your Products list. This cannot be undone.`)) return;
                      void run(async () => {
                        await deleteProduct(editing.id);
                        setEditing(null);
                        reload();
                      }, "Product deleted.");
                    }}
                  >
                    Delete everywhere
                  </button>
                </div>
              </div>
            </div>
          )}
        </Drawer>
      )}
    </div>
  );
}

function StockPill({ p }: { p: SiteProduct }) {
  const text = !p.isVisible ? "Hidden" : p.trackStock ? (p.inStock ? `${p.stock ?? 0} in stock` : "Sold out") : "Showing";
  const tone = !p.isVisible ? "bg-sand text-muted" : p.trackStock && !p.inStock ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700";
  return <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold", tone)}>{text}</span>;
}

/** A panel from the right edge (the whole screen on a phone) that holds one product's details. */
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = before;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button type="button" aria-label="Close" tabIndex={-1} className="absolute inset-0 cursor-default bg-black/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} className="relative flex h-full w-full max-w-[560px] flex-col bg-card shadow-xl">
        <div className="flex items-center gap-3 border-b border-line bg-card px-4 py-3">
          <h2 className="m-0 min-w-0 flex-1 truncate text-[17px] font-extrabold">{title}</h2>
          <button ref={close} type="button" onClick={onClose} className={small}>Done</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function Photos({ product, busy, run, onChange, base }: { base?: string; product: SiteProduct; busy: boolean; run: (c: () => Promise<void>, done?: string) => Promise<boolean>; onChange: (p: SiteProduct) => void }) {
  const full = product.photos.length >= MAX_PRODUCT_PHOTOS;
  return (
    <div>
      <p className="text-[13px] font-semibold">Photos</p>
      <p className="text-[12px] text-muted">The first photo is the main one. Up to {MAX_PRODUCT_PHOTOS}.</p>
      <ul className="mt-1.5 flex flex-wrap gap-2">
        {product.photos.map((photo, i) => (
          <li key={photo.path} className="relative size-20 overflow-hidden rounded-[10px] border border-line-strong">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt="" className="size-full object-cover" />
            <button type="button" disabled={busy} aria-label="Remove this photo" className="absolute right-0.5 top-0.5 flex size-5 items-center justify-center rounded-full bg-black/70 text-[12px] leading-none text-white" onClick={() => void run(async () => onChange(await keepProductPhotos(product.id, product.photos.filter((_, n) => n !== i).map((x) => x.path), base)))}>
              ×
            </button>
            {i > 0 && (
              <button type="button" disabled={busy} className="absolute bottom-0.5 left-0.5 rounded bg-black/70 px-1 text-[11px] font-semibold text-white" onClick={() => void run(async () => onChange(await keepProductPhotos(product.id, [photo.path, ...product.photos.filter((_, n) => n !== i).map((x) => x.path)], base)))}>
                Make main
              </button>
            )}
          </li>
        ))}
        {!full && (
          <li>
            <label className={cn("flex size-20 cursor-pointer items-center justify-center rounded-[10px] border border-dashed border-line-strong text-[12px] font-semibold text-muted hover:text-ink", busy && "pointer-events-none opacity-50")}>
              + Add
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []).slice(0, MAX_PRODUCT_PHOTOS - product.photos.length);
                  e.target.value = "";
                  if (files.length) void run(async () => onChange(await addProductPhotos(product.id, files, base)), "Photos saved.");
                }}
              />
            </label>
          </li>
        )}
      </ul>
    </div>
  );
}

export function ProductForm({ product, units, categories, busy, submitLabel, onSubmit, visibleLabel = "Show on my website" }: { visibleLabel?: string; product?: SiteProduct; units: SiteUnit[]; categories: string[]; busy: boolean; submitLabel: string; onSubmit: (input: ProductInput) => Promise<boolean> }) {
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    category: product?.category ?? "",
    price: product ? String(product.priceNaira) : "",
    compare: product?.compareAtPrice ? String(Math.round(product.compareAtPrice / 100)) : "",
    unit: product?.unit ?? "piece",
    track: product?.trackStock ?? false,
    stock: product?.stock != null ? String(product.stock) : "",
    visible: product?.isVisible ?? true,
    featured: product?.featured ?? false,
    lead: String(product?.leadDays ?? 0),
    noteLabel: product?.noteLabel ?? "",
  });
  const [problem, setProblem] = useState("");
  // With sizes, stock is counted size by size, under Sizes.
  const sized = (product?.options.length ?? 0) > 0;
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const price = Math.round(Number(form.price));
    const compare = form.compare.trim() ? Math.round(Number(form.compare)) : null;
    if (!form.name.trim()) return setProblem("Give the product a name.");
    if (!Number.isFinite(price) || price < 1) return setProblem("Give the price in naira, like 4500.");
    if (compare !== null && (!Number.isFinite(compare) || compare <= price)) return setProblem("The “was” price must be more than the price.");
    setProblem("");

    const ok = await onSubmit({
      name: form.name.trim(),
      description: form.description.trim() || null,
      category: form.category.trim() || null,
      price_naira: price,
      compare_at_price_naira: compare,
      unit: form.unit,
      ...(sized ? {} : { track_stock: form.track, stock: form.track ? Math.max(0, Number(form.stock) || 0) : null }),
      is_visible: form.visible,
      is_featured: form.featured,
      lead_days: Math.max(0, Math.min(30, Math.round(Number(form.lead) || 0))),
      note_label: form.noteLabel.trim() || null,
    });
    if (ok && !product) setForm({ ...form, name: "", description: "", price: "", compare: "", stock: "" });
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block">
        <span className="text-[13px] font-semibold">Name</span>
        <input className={cn(field, "mt-1")} value={form.name} maxLength={120} disabled={busy} onChange={set("name")} />
      </label>
      <label className="block">
        <span className="text-[13px] font-semibold">Category</span>
        <input className={cn(field, "mt-1")} value={form.category} maxLength={40} list="product-categories" placeholder="Like Shoes or Bags (optional)" disabled={busy} onChange={set("category")} />
        <datalist id="product-categories">
          {categories.map((c) => <option key={c} value={c} />)}
        </datalist>
        <span className="mt-1 block text-xs text-muted">Shops show these as buttons above the products, so people can pick a kind.</span>
      </label>
      <label className="block">
        <span className="text-[13px] font-semibold">About it</span>
        <textarea className={cn(field, "mt-1 h-24 py-2")} value={form.description} maxLength={3000} disabled={busy} onChange={set("description")} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[13px] font-semibold">Price (₦)</span>
          <input className={cn(field, "mt-1")} inputMode="numeric" value={form.price} placeholder="4500" disabled={busy} onChange={set("price")} />
        </label>
        <label className="block">
          <span className="text-[13px] font-semibold">Old price (₦)</span>
          <input className={cn(field, "mt-1")} inputMode="numeric" value={form.compare} placeholder="Optional" disabled={busy} onChange={set("compare")} />
        </label>
      </div>
      <label className="block">
        <span className="text-[13px] font-semibold">Sold by</span>
        <select className={cn(field, "mt-1")} value={form.unit} disabled={busy} onChange={set("unit")}>
          {(units.length ? units : [{ key: "piece", label: "piece", minQuantity: 1, quantityStep: 1 }]).map((u) => (
            <option key={u.key} value={u.key}>{u.label}</option>
          ))}
        </select>
      </label>
      {!sized && <label className="flex items-center gap-2.5 text-[13px]">
        <input type="checkbox" className="size-4" checked={form.track} disabled={busy} onChange={(e) => setForm({ ...form, track: e.target.checked })} />
        <span className="font-semibold">Count how many I have</span>
      </label>}
      {!sized && form.track && (
        <label className="block">
          <span className="text-[13px] font-semibold">How many in stock</span>
          <input className={cn(field, "mt-1")} inputMode="decimal" value={form.stock} disabled={busy} onChange={set("stock")} />
        </label>
      )}
      <label className="flex items-center gap-2.5 text-[13px]">
        <input type="checkbox" className="size-4" checked={form.visible} disabled={busy} onChange={(e) => setForm({ ...form, visible: e.target.checked })} />
        <span className="font-semibold">{visibleLabel}</span>
      </label>
      <label className="flex items-center gap-2.5 text-[13px]">
        <input type="checkbox" className="size-4" checked={form.featured} disabled={busy} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
        <span className="font-semibold">Feature it</span>
        <span className="text-muted">(shows under a “Featured” tab in shops that have one)</span>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-[13px] font-semibold">Notice you need</span>
          <select className={cn(field, "mt-1")} value={form.lead} disabled={busy} onChange={set("lead")}>
            <option value="0">None. Ready when ordered</option>
            {[1, 2, 3, 4, 5, 7, 10, 14].map((n) => <option key={n} value={n}>{n} {n === 1 ? "day" : "days"} before</option>)}
          </select>
          <span className="mt-1 block text-[12px] text-muted">For cakes and other made-to-order items. Customers choose a date at least this far ahead.</span>
        </label>
        <label className="block">
          <span className="text-[13px] font-semibold">Ask the customer for (optional)</span>
          <input className={cn(field, "mt-1")} value={form.noteLabel} maxLength={40} disabled={busy} placeholder="Message on the cake" onChange={set("noteLabel")} />
          <span className="mt-1 block text-[12px] text-muted">Adds a short box on this item, like a message to write on a cake.</span>
        </label>
      </div>
      {problem && <p role="alert" className="text-[13px] text-red-600">{problem}</p>}
      <button type="submit" disabled={busy} className="inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
        {submitLabel}
      </button>
    </form>
  );
}
