import { API_URL } from "./laravel";
import { camelKeys } from "../camel";
import { toQuery, type Slice, type SliceParams } from "../store-slice";
import type { PublishedProduct, PublishedSite } from "./sites";

/**
 * The products a page needs, without sending all of them. A shop can have thousands, so the page gets a first slice
 * (the default grids and "you may also like"), the exact products for any section that shows chosen categories or
 * picked products, the number of products, and the categories with their counts.
 */
export type { Slice, SliceParams } from "../store-slice";

/** Fetches one slice. `null` when the shop's products cannot be reached (the page still shows without them). */
export type SliceSource = (params: SliceParams) => Promise<Slice | null>;

const POOL = 60;

async function read(res: Response): Promise<Slice | null> {
  if (!res.ok) return null;
  const body = await res.json().catch(() => null);
  return Array.isArray(body?.data) ? camelKeys<Slice>(body) : null;
}

/** The live shop's products: cached for half a minute, and cleared when the owner publishes or deletes. */
export const publishedSource = (name: string): SliceSource => async (params) => {
  try {
    return await read(await fetch(`${API_URL}/sites/${name}/products${toQuery(params)}`, { headers: { Accept: "application/json" }, next: { revalidate: 30, tags: [`site:${name}`] } }));
  } catch {
    return null;
  }
};

/**
 * The owner's own preview: their products as they are now, never cached. If the slice address is not there (an older
 * server), their product list is read instead and sliced here, which is fine for a preview.
 */
export const draftSource = (headers: Record<string, string>): SliceSource => async (params) => {
  try {
    const res = await fetch(`${API_URL}/me/site/store-products${toQuery(params)}`, { headers, cache: "no-store" });
    if (res.ok) return await read(res);
    if (res.status !== 404 && res.status !== 405) return null;

    const list = await fetch(`${API_URL}/me/site/products?per_page=100&status=visible`, { headers, cache: "no-store" });
    const body = list.ok ? await list.json().catch(() => null) : null;
    if (!Array.isArray(body?.data)) return null;
    const all = camelKeys<PublishedProduct[]>(body.data);
    let rows = all;
    if (params.slug) rows = rows.filter((p) => p.slug === params.slug);
    if (params.category) rows = rows.filter((p) => p.category === params.category);
    if (params.categories?.length) rows = rows.filter((p) => !!p.category && params.categories!.includes(p.category));
    if (params.ids?.length) rows = params.ids.map((id) => rows.find((p) => p.id === id)).filter((p): p is PublishedProduct => !!p);
    if (params.exclude) rows = rows.filter((p) => p.id !== params.exclude);
    const counts = new Map<string, number>();
    for (const p of all) if (p.category) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    return {
      data: rows.slice(params.offset ?? 0, (params.offset ?? 0) + (params.limit ?? 60)),
      total: rows.length,
      all: body.meta?.total ?? all.length,
      categories: [...counts.entries()].sort((x, y) => x[0].localeCompare(y[0])).map(([name, count]) => ({ name, count })),
    };
  } catch {
    return null;
  }
};

type Section = { id: number; type: string; content: Record<string, unknown> };

/**
 * Adds what the page needs to the site: a first slice of products, the total, the categories, and the chosen
 * products for sections that don't show everything. A slice is as long as the design asks (a menu may want more).
 */
export async function withStoreData(site: PublishedSite, source: SliceSource, pool = POOL): Promise<PublishedSite> {
  const first = await source({ limit: Math.min(pool, POOL) });
  if (!first) return { ...site, products: [] };
  if (!site.basePath && first.all === 0) return { ...withoutEmptyShop(site), products: [], productTotal: 0 };

  let products = first.data;
  // A menu design lists everything in groups, so it asks for more than one slice, up to 300.
  for (let offset = products.length; pool > POOL && offset < Math.min(first.total, pool); offset += POOL) {
    const more = await source({ offset, limit: POOL });
    if (!more || more.data.length === 0) break;
    products = [...products, ...more.data];
  }

  const sectionProducts: Record<string, PublishedProduct[]> = {};
  const sections: Section[] = site.pages.flatMap((p) => p.sections as unknown as Section[]).filter((s) => s.type === "products" || s.type === "sale");
  await Promise.all(
    sections.map(async (s) => {
      const f = s.content.filter as { by?: string; categories?: unknown; picked?: unknown } | undefined;
      if (f?.by === "categories") {
        const names = (Array.isArray(f.categories) ? f.categories : []).filter((n): n is string => typeof n === "string").slice(0, 20);
        const got = names.length ? await source({ categories: names, limit: POOL }) : null;
        sectionProducts[String(s.id)] = got?.data ?? [];
      } else if (f?.by === "picked") {
        const ids = (Array.isArray(f.picked) ? f.picked : []).filter((n): n is number => typeof n === "number").slice(0, POOL);
        const got = ids.length ? await source({ ids, limit: POOL }) : null;
        sectionProducts[String(s.id)] = got?.data ?? [];
      }
    }),
  );

  return { ...site, products, productTotal: first.all, productCategories: first.categories, sectionProducts };
}

/**
 * A live shop with nothing in it yet shows no empty shop: the products parts are left out, and a page that was only
 * about them drops out of the menu. Both come back by themselves as soon as there is a product.
 */
function withoutEmptyShop(site: PublishedSite): PublishedSite {
  const pages = site.pages.map((page) => {
    const sections = page.sections.filter((s) => s.type !== "products" && s.type !== "sale");
    const bare = page.slug !== "" && sections.length < page.sections.length && sections.every((s) => s.type === "cta" || s.type === "text");
    return { ...page, sections, showInMenu: bare ? false : page.showInMenu };
  });
  return { ...site, pages };
}

/** What a product page needs: the product's neighbours for "You may also like". */
export async function withSimilar(site: PublishedSite, product: PublishedProduct, source: SliceSource): Promise<PublishedSite> {
  const [same, rest] = await Promise.all([
    product.category ? source({ category: product.category, exclude: product.id, limit: 4 }) : Promise.resolve(null),
    source({ exclude: product.id, limit: 8 }),
  ]);
  const seen = new Set<number>();
  const products = [...(same?.data ?? []), ...(rest?.data ?? [])].filter((p) => !seen.has(p.id) && seen.add(p.id));
  return { ...site, products: [product, ...products], productTotal: rest?.all, productCategories: rest?.categories };
}

/** A category's own page: the shop's categories, the real name for an address part, and the first 24 of its products. */
export async function withCategory(site: PublishedSite, source: SliceSource, wanted: string, findCategory: (s: { productCategories?: { name: string }[] }, n: string) => string | null): Promise<{ site: PublishedSite; name: string; total: number } | null> {
  const head = await source({ limit: 1 });
  const name = head ? findCategory({ productCategories: head.categories }, wanted) : null;
  if (!head || !name) return null;
  const first = await source({ category: name, limit: 24 });
  return { site: { ...site, products: first?.data ?? [], productTotal: head.all, productCategories: head.categories }, name, total: first?.total ?? 0 };
}

/** One product by its address, with its neighbours for "You may also like"; null when there is none. */
export async function withProduct(site: PublishedSite, source: SliceSource, slug: string): Promise<{ site: PublishedSite; product: PublishedProduct } | null> {
  const found = await source({ slug, limit: 1 });
  const product = found?.data[0];
  if (!product) return null;
  return { site: await withSimilar(site, product, source), product };
}
