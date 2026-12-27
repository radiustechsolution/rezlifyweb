import type { Metadata } from "next";
import { renderOrderLookup, renderCategory, renderProduct, renderTemplate } from "@/components/site-templates";
import { getDraftSite } from "@/lib/server/draft-site";
import { findCategory } from "@/components/site-templates/anchor/helpers";
import { withCategory, withProduct, withStoreData } from "@/lib/server/store-data";
import { findPage } from "@/lib/server/sites";

/** The owner's own preview of their website while they edit it. Shown inside the editor; never indexed. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: "Preview" }, robots: { index: false, follow: false } };

function Message({ title, text }: { title: string; text: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 text-center">
      <div>
        <p className="text-lg font-extrabold">{title}</p>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
    </main>
  );
}

export default async function Preview({ params, searchParams }: { params: Promise<{ slug?: string[] }>; searchParams: Promise<{ check?: string }> }) {
  const { slug } = await params;
  const found = await getDraftSite();

  if (found.kind === "signin") return <Message title="Please sign in" text="Sign in to see your website preview." />;
  if (found.kind === "none") return <Message title="No website yet" text="Start your website to see a preview." />;
  if (found.kind === "down") return <Message title="Preview is taking a break" text="Make a small change or reload in a moment." />;

  const parts = slug ?? [];
  if (parts.length === 2 && parts[0] === "shop" && parts[1] === "order") return renderOrderLookup(found.site);
  if (parts.length === 2 && parts[0] === "shop") {
    const view = await withProduct(found.site, found.source, parts[1]);
    if (!view) return <Message title="Product not found" text="It may be hidden or removed." />;
    return renderProduct(view.site, view.product);
  }
  if (parts.length === 2 && parts[0] === "category") {
    const view = await withCategory(found.site, found.source, parts[1], findCategory);
    if (!view) return <Message title="Category not found" text="No visible product is in it." />;
    return renderCategory(view.site, view.name, view.total);
  }

  const page = parts.length <= 1 ? findPage(found.site, parts.join("/")) : null;
  if (!page) return <Message title="This page is hidden" text="Show the page to see it here. Visitors can't see hidden pages." />;

  const sells = found.site.pages.some((p) => p.sections.some((s) => s.type === "products" || s.type === "sale"));
  const site = sells ? await withStoreData(found.site, found.source, found.site.templateKey === "swift" ? 300 : 60) : found.site;
  // The check before publishing reads this page without showing it: the bars alone, then each part by itself,
  // so it can tell which part has something unfinished, whichever design draws it.
  if ((await searchParams).check) {
    return (
      <>
        <div data-rz-chrome="">{renderTemplate(site, { ...page, sections: [] })}</div>
        {page.sections.map((section) => (
          <div key={section.id} data-rz-part={section.id}>{renderTemplate(site, { ...page, sections: [section] })}</div>
        ))}
      </>
    );
  }

  return renderTemplate(site, page);
}
