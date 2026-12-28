"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSessionStatus } from "@/lib/session";
import { addProduct, ALL_PRODUCTS, deleteProduct, fetchLibrary, saveProduct, type Library, type LibraryRow, type LibraryShow, type SiteProduct } from "@/lib/site-products";
import { marketHref, studioHref } from "@/lib/studio-host";
import { cn } from "@/lib/utils";
import { MarketSwitch } from "../website/MarketSwitch";
import { SizeStock } from "../website/SizeStock";
import { BuilderLoading } from "../website/builder/BuilderLoading";
import { ProductChoices } from "../website/ProductChoices";
import { Drawer, Photos, ProductForm } from "../website/ProductManager";

const naira = (kobo: number) => `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
const small = "inline-flex h-8 items-center rounded-[8px] border border-line-strong bg-card px-2.5 text-[13px] font-semibold text-ink hover:border-ink/40";
const COLUMNS = "md:grid-cols-[1fr_110px_90px_170px_120px_64px]";

/** What an ad's state is called here. */
const MARKET: Record<string, string> = { active: "Live", pending_review: "Being checked", rejected: "Not approved", sold: "Sold", paused: "Paused", draft: "Draft", removed: "Taken down" };

const TABS: { key: LibraryShow; label: string }[] = [
  { key: "", label: "All" },
  { key: "website", label: "On a website" },
  { key: "market", label: "In marketplace" },
  { key: "sold_out", label: "Sold out" },
];

/** Everything the account sells in one list: website products, products not on a website yet, and marketplace ads. */
export function ProductLibrary() {
  const status = useSessionStatus();
  const [list, setList] = useState<Library | null>(null);
  const [query, setQuery] = useState<{ page: number; q: string; show: LibraryShow }>({ page: 1, q: "", show: "" });
  const [typed, setTyped] = useState("");
  const [editing, setEditing] = useState<SiteProduct | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const ticket = useRef(0);

  const load = useCallback((q: { page: number; q: string; show: LibraryShow }) => {
    const mine = ++ticket.current;
    fetchLibrary(q)
      .then((r) => {
        if (mine !== ticket.current) return;
        if (r.data.length === 0 && r.meta.page > 1 && r.meta.lastPage < r.meta.page) return setQuery((cur) => ({ ...cur, page: r.meta.lastPage }));
        setList(r);
        setError("");
      })
      .catch((e) => mine === ticket.current && setError(e instanceof Error ? e.message : "We couldn't load your products."));
  }, []);

  useEffect(() => {
    if (status === "guest") window.location.replace(`/login?next=${encodeURIComponent("/account/products")}`);
    if (status === "authenticated") load(query);
  }, [status, query, load]);

  useEffect(() => {
    const t = window.setTimeout(() => setQuery((cur) => (cur.q === typed.trim() ? cur : { ...cur, q: typed.trim(), page: 1 })), 300);
    return () => window.clearTimeout(t);
  }, [typed]);

  const run = useCallback(async (change: () => Promise<void>, done?: string) => {
    setBusy(true);
    const flash = (message: string) => {
      setNotice(message);
      window.setTimeout(() => setNotice(""), 4000);
    };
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
  }, []);

  if (error && !list) return <p className="text-center text-sm text-muted">{error}</p>;
  if (!list) return <BuilderLoading label="Loading your products…" />;

  const changed = (next: SiteProduct) => {
    setEditing((cur) => (cur && cur !== "new" && cur.id === next.id ? next : cur));
    load(query);
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-muted">One list for your websites and the marketplace. {list.counts.all.toLocaleString("en-NG")} {list.counts.all === 1 ? "product" : "products"}.</p>
        </div>
        <button type="button" disabled={busy} onClick={() => setEditing("new")} className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-brand-500 px-5 text-sm font-bold text-white hover:bg-brand-600 disabled:opacity-40 sm:w-auto">+ Add product</button>
      </div>

      {notice && <p role="status" className="fixed bottom-5 left-1/2 z-[60] m-0 max-w-[90vw] -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-center text-sm font-medium text-card">{notice}</p>}

      <div className="mt-5 flex flex-col gap-2 lg:flex-row lg:items-center">
        <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={80} placeholder="Search your products" aria-label="Search your products" className="h-10 w-full min-w-0 shrink-0 rounded-[10px] lg:w-auto lg:flex-1 border border-line-strong bg-card px-3 text-[14px] placeholder:text-subtle focus:border-ink/40 focus:outline-none" />
        <div className="flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Show">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={query.show === t.key} onClick={() => setQuery((cur) => ({ ...cur, show: t.key, page: 1 }))} className={cn("h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold", query.show === t.key ? "border-ink bg-ink text-card" : "border-line-strong bg-card hover:border-ink/40")}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className={cn("mt-3 hidden gap-3 border-b border-line px-2 py-2 text-[12px] font-semibold text-subtle md:grid", COLUMNS)}>
        <span>Product</span><span>Price</span><span>In stock</span><span>Websites</span><span>Marketplace</span><span />
      </div>

      {list.data.length === 0 ? (
        <p className="m-0 py-12 text-center text-sm text-muted">{query.q || query.show ? "Nothing matches that." : "No products yet. Add your first one."}</p>
      ) : (
        <ul className="m-0 list-none p-0">
          {list.data.map((row) => (
            <Line key={`${row.kind}-${row.id}`} row={row} onEdit={() => row.product && setEditing(row.product)} />
          ))}
        </ul>
      )}

      {list.meta.lastPage > 1 && (
        <div className="mt-4 flex items-center justify-end gap-2 text-[13px] text-muted">
          <button type="button" className={cn(small, "disabled:opacity-40")} disabled={list.meta.page <= 1} onClick={() => setQuery((cur) => ({ ...cur, page: list.meta.page - 1 }))}>Back</button>
          <span className="font-semibold text-ink">Page {list.meta.page} of {list.meta.lastPage}</span>
          <button type="button" className={cn(small, "disabled:opacity-40")} disabled={list.meta.page >= list.meta.lastPage} onClick={() => setQuery((cur) => ({ ...cur, page: list.meta.page + 1 }))}>Next</button>
        </div>
      )}

      {editing && (
        <Drawer title={editing === "new" ? "Add a product" : editing.name} onClose={() => setEditing(null)}>
          {editing === "new" ? (
            <>
              <p className="mt-0 text-[13px] text-muted">It is saved to your list and is not on any website yet. You can add photos after this.</p>
              <ProductForm
                categories={list.categories}
                units={list.units}
                busy={busy}
                submitLabel="Save product"
                visibleLabel="Visible to customers"
                onSubmit={(input) =>
                  run(async () => {
                    const created = await addProduct(input, ALL_PRODUCTS);
                    setEditing(created);
                    load(query);
                  }, "Product added. Add photos next.")
                }
              />
            </>
          ) : (
            <div className="space-y-4">
              <Photos base={ALL_PRODUCTS} product={editing} busy={busy} run={run} onChange={changed} />
              <ProductForm
                key={`${editing.id}-${editing.name}-${editing.priceNaira}-${editing.isVisible}-${editing.stock}`}
                product={editing}
                categories={list.categories}
                units={list.units}
                busy={busy}
                submitLabel="Save changes"
                visibleLabel="Visible to customers"
                onSubmit={(input) => run(async () => changed(await saveProduct(editing.id, input, ALL_PRODUCTS)), "Saved.")}
              />
              <SizeStock base={ALL_PRODUCTS} key={`sizes-${editing.id}`} product={editing} busy={busy} run={run} onChange={changed} />
              <MarketSwitch key={`market-${editing.id}`} product={editing} onChanged={() => load(query)} />
              <ProductChoices base={ALL_PRODUCTS} key={`choices-${editing.id}`} product={editing} busy={busy} run={run} onChange={changed} />
              <button
                type="button"
                disabled={busy}
                className="text-[13px] font-semibold text-red-600 hover:underline"
                onClick={() => {
                  if (!window.confirm(`Remove “${editing.name}”? It comes off your websites too.`)) return;
                  void run(async () => {
                    await deleteProduct(editing.id, ALL_PRODUCTS);
                    setEditing(null);
                    load(query);
                  }, "Product removed.");
                }}
              >
                Remove this product
              </button>
            </div>
          )}
        </Drawer>
      )}
    </>
  );
}

function Line({ row, onEdit }: { row: LibraryRow; onEdit: () => void }) {
  const stock = row.soldOut ? <span className="font-bold text-red-600">Sold out</span> : row.stock ?? "—";
  const websites = row.websites.length ? row.websites.join(", ") : "Not on a website";
  const market = row.market ? (row.kind === "product" && row.market === "sold" ? "Sold out" : MARKET[row.market] ?? row.market) : "Not listed";
  const edit = row.kind === "ad" ? (
    <a href={marketHref(`/account/ads/${row.id}/edit`)} className={small}>Edit</a>
  ) : (
    <button type="button" onClick={onEdit} className={small}>Edit</button>
  );

  return (
    <li className={cn("grid grid-cols-[1fr_auto] items-center gap-3 border-b border-line px-2 py-3", COLUMNS)}>
      <div className="flex min-w-0 items-center gap-3">
        {row.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={row.photo} alt="" loading="lazy" className="size-14 shrink-0 rounded-[10px] border border-line object-cover md:size-12" />
        ) : (
          <span className="flex size-14 shrink-0 items-center justify-center rounded-[10px] bg-sand text-[10px] text-muted md:size-12">No photo</span>
        )}
        <div className="min-w-0">
          <p className="m-0 truncate text-[14px] font-bold">{row.name}</p>
          <p className="m-0 truncate text-[12px] text-muted">{row.kind === "ad" ? "Marketplace ad" : row.product?.category ?? "Product"}</p>
          <p className="m-0 text-[12px] text-muted md:hidden">{naira(row.price)} · {row.soldOut ? "Sold out" : row.stock === null ? "Available" : `${row.stock} in stock`}</p>
          <p className="m-0 truncate text-[12px] text-muted md:hidden">{websites}{row.market ? ` · Marketplace: ${market}` : ""}</p>
        </div>
      </div>
      <span className="hidden text-[13px] font-bold md:block">{naira(row.price)}</span>
      <span className="hidden text-[13px] md:block">{stock}</span>
      <span className={cn("hidden truncate text-[13px] md:block", !row.websites.length && "text-subtle")}>{websites}</span>
      <span className={cn("hidden text-[13px] md:block", !row.market && "text-subtle", row.market === "active" && "font-semibold text-brand-500")}>{market}</span>
      <span className="justify-self-end">{edit}</span>
    </li>
  );
}
