import type { Metadata } from "next";
import { PreviewBanner } from "@/components/site-templates/PreviewBanner";
import { renderOrderLookup, renderCategory, renderProduct, renderTemplate } from "@/components/site-templates";
import { getSharedPreview } from "@/lib/server/shared-preview";
import { findPage } from "@/lib/server/sites";

/** A temporary link to a website that is still being built. Never indexed, and gone when the link expires. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: "Website preview" }, robots: { index: false, follow: false } };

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

export default async function SharedPreviewPage({ params }: { params: Promise<{ token: string; slug?: string[] }> }) {
  const { token, slug } = await params;
  const found = await getSharedPreview(token);

  if (found.kind === "gone") return <Message title="This preview link has ended" text="Ask the owner of the website for a new one." />;
  if (found.kind === "down") return <Message title="Preview is taking a break" text="Reload in a moment." />;

  const parts = slug ?? [];
  let body;
  if (parts.length === 2 && parts[0] === "shop" && parts[1] === "order") {
    body = renderOrderLookup(found.site);
  } else if (parts.length === 2 && parts[0] === "shop") {
    const product = found.site.products?.find((p) => p.slug === parts[1]);
    body = product ? renderProduct(found.site, product) : <Message title="Product not found" text="It may be hidden or removed." />;
  } else if (parts.length === 2 && parts[0] === "category") {
    body = renderCategory(found.site, parts[1], undefined) ?? <Message title="Category not found" text="No visible product is in it." />;
  } else {
    const page = parts.length <= 1 ? findPage(found.site, parts.join("/")) : null;
    body = page ? renderTemplate(found.site, page) : <Message title="Page not found" text="This page is not part of the website, or it is hidden." />;
  }

  return (
    <>
      {body}
      <PreviewBanner expiresAt={found.expiresAt} />
    </>
  );
}
