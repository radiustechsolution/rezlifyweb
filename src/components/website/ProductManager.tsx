"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useMemo } from "react";
import { useSessionStatus } from "@/lib/session";
import {
  addProduct,
  addProductPhotos,
  deleteProduct,
  fetchProducts,
  keepProductPhotos,
  MAX_PRODUCT_PHOTOS,
  orderProducts,
  saveProduct,
  type ProductInput,
  type SiteProduct,
  type SiteUnit,
} from "@/lib/site-products";
import { cn } from "@/lib/utils";
import { BuilderLoading } from "./builder/BuilderLoading";
import { ProductChoices } from "./ProductChoices";

const field = "h-10 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none";
const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

/** The owner's products: add, change, photograph, order and remove them. */
export function ProductManager() {
  const status = useSessionStatus();
  const [products, setProducts] = useState<SiteProduct[] | null>(null);
  const [units, setUnits] = useState<SiteUnit[]>([]);
  const [max, setMax] = useState(300);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<number | "new" | null>(null);
  const categories = useMemo(() => [...new Set((products ?? []).map((p) => p.category).filter((c): c is string => !!c))].sort(), [products]);

  useEffect(() => {
    if (status === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/website/products")}`);
    if (status !== "authenticated") return;
    fetchProducts()
      .then((r) => {
        setProducts(r.data);
        setUnits(r.units);
        setMax(r.max);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "We couldn't load your products."));
  }, [status]);

  const flash = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
  }, []);

  /** Runs one change; failures are shown, never swallowed. Returns whether it worked. */
  const run = useCallback(
    async (change: () => Promise<void>, done?: string) => {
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

  const replace = (next: SiteProduct) => setProducts((all) => (all ?? []).map((p) => (p.id === next.id ? next : p)));

  if (error) return <p className="text-center text-sm text-muted">{error}</p>;
  if (products === null) return <BuilderLoading label="Loading your products…" />;

  const move = (i: number, by: -1 | 1) => {
    const next = [...products];
    const [p] = next.splice(i, 1);
    next.splice(i + by, 0, p);
    const before = products;
    setProducts(next);
    void run(() => orderProducts(next.map((x) => x.id)).then(() => undefined)).then((ok) => !ok && setProducts(before));
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/account/website" className="text-sm font-semibold text-muted hover:text-ink">
        ← Your website
      </Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-muted">What you sell on your website. Changes go live when you publish.</p>
        </div>
        <button type="button" disabled={busy || products.length >= max} onClick={() => setOpenId(openId === "new" ? null : "new")} className="inline-flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-3 disabled:opacity-50">
          {openId === "new" ? "Close" : "+ Add product"}
        </button>
      </div>

      {notice && (
        <p role="status" className="mt-3 rounded-[10px] bg-ink px-4 py-2.5 text-sm font-medium text-white">
          {notice}
        </p>
      )}

      {openId === "new" && (
        <div className="mt-4 rounded-[16px] border border-line bg-card p-4">
          <ProductForm
            categories={categories}
            units={units}
            busy={busy}
            submitLabel="Add product"
            onSubmit={async (input) => {
              let ok = false;
              await run(async () => {
                const created = await addProduct(input);
                setProducts((all) => [...(all ?? []), created]);
                setOpenId(created.id);
                ok = true;
              }, "Product added. Add photos next.");
              return ok;
            }}
          />
        </div>
      )}

      <ul className="mt-4 space-y-3">
        {products.length === 0 && openId !== "new" && (
          <li className="rounded-[12px] border border-dashed border-line-strong p-6 text-center text-sm text-muted">No products yet. Add your first one.</li>
        )}
        {products.map((p, i) => (
          <li key={p.id} className={cn("rounded-[14px] border bg-card", p.isVisible ? "border-line" : "border-dashed border-line-strong opacity-80")}>
            <div className="flex flex-wrap items-center gap-2 p-3">
              <button type="button" onClick={() => setOpenId(openId === p.id ? null : p.id)} aria-expanded={openId === p.id} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                {p.photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.photos[0].url} alt="" className="size-12 shrink-0 rounded-[10px] border border-line-strong object-cover" />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-[10px] border border-dashed border-line-strong text-[11px] text-muted">Photo</span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-bold">{p.name}</span>
                  <span className="block truncate text-[13px] text-muted">
                    {naira(p.priceNaira)} · {p.isVisible ? (p.trackStock ? (p.inStock ? `${p.stock ?? 0} in stock` : "Sold out") : "Showing") : "Hidden from your website"}
                  </span>
                </span>
              </button>
              <button type="button" className={small} disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
              <button type="button" className={small} disabled={busy || i === products.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
            </div>

            {openId === p.id && (
              <div className="space-y-4 border-t border-line p-3">
                <Photos product={p} busy={busy} run={run} onChange={replace} />
                <ProductForm
                  categories={categories}
                  key={`${p.id}-${p.name}-${p.priceNaira}-${p.isVisible}-${p.stock}`}
                  product={p}
                  units={units}
                  busy={busy}
                  submitLabel="Save changes"
                  onSubmit={async (input) => {
                    let ok = false;
                    await run(async () => {
                      replace(await saveProduct(p.id, input));
                      ok = true;
                    }, "Saved.");
                    return ok;
                  }}
                />
                <ProductChoices key={`choices-${p.id}`} product={p} others={products} busy={busy} run={run} onChange={replace} />
                <button
                  type="button"
                  disabled={busy}
                  className="text-[13px] font-semibold text-red-600 hover:underline"
                  onClick={() => {
                    if (!window.confirm(`Remove “${p.name}”? You can hide it instead.`)) return;
                    void run(async () => {
                      await deleteProduct(p.id);
                      setProducts((all) => (all ?? []).filter((x) => x.id !== p.id));
                      setOpenId(null);
                    }, "Product removed.");
                  }}
                >
                  Remove this product
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Photos({ product, busy, run, onChange }: { product: SiteProduct; busy: boolean; run: (c: () => Promise<void>, done?: string) => Promise<boolean>; onChange: (p: SiteProduct) => void }) {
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
            <button type="button" disabled={busy} aria-label="Remove this photo" className="absolute right-0.5 top-0.5 flex size-5 items-center justify-center rounded-full bg-black/70 text-[12px] leading-none text-white" onClick={() => void run(async () => onChange(await keepProductPhotos(product.id, product.photos.filter((_, n) => n !== i).map((x) => x.path))))}>
              ×
            </button>
            {i > 0 && (
              <button type="button" disabled={busy} className="absolute bottom-0.5 left-0.5 rounded bg-black/70 px-1 text-[11px] font-semibold text-white" onClick={() => void run(async () => onChange(await keepProductPhotos(product.id, [photo.path, ...product.photos.filter((_, n) => n !== i).map((x) => x.path)])))}>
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
                  if (files.length) void run(async () => onChange(await addProductPhotos(product.id, files)), "Photos saved.");
                }}
              />
            </label>
          </li>
        )}
      </ul>
    </div>
  );
}

function ProductForm({ product, units, categories, busy, submitLabel, onSubmit }: { product?: SiteProduct; units: SiteUnit[]; categories: string[]; busy: boolean; submitLabel: string; onSubmit: (input: ProductInput) => Promise<boolean> }) {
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
      track_stock: form.track,
      stock: form.track ? Math.max(0, Number(form.stock) || 0) : null,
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
      <label className="flex items-center gap-2.5 text-[13px]">
        <input type="checkbox" className="size-4" checked={form.track} disabled={busy} onChange={(e) => setForm({ ...form, track: e.target.checked })} />
        <span className="font-semibold">Count how many I have</span>
      </label>
      {form.track && (
        <label className="block">
          <span className="text-[13px] font-semibold">How many in stock</span>
          <input className={cn(field, "mt-1")} inputMode="decimal" value={form.stock} disabled={busy} onChange={set("stock")} />
        </label>
      )}
      <label className="flex items-center gap-2.5 text-[13px]">
        <input type="checkbox" className="size-4" checked={form.visible} disabled={busy} onChange={(e) => setForm({ ...form, visible: e.target.checked })} />
        <span className="font-semibold">Show on my website</span>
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
