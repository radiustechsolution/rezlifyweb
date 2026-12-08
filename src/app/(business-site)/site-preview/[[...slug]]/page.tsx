import type { Metadata } from "next";
import { renderTemplate } from "@/components/site-templates";
import { getDraftSite } from "@/lib/server/draft-site";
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

export default async function Preview({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const found = await getDraftSite();

  if (found.kind === "signin") return <Message title="Please sign in" text="Sign in to see your website preview." />;
  if (found.kind === "none") return <Message title="No website yet" text="Start your website to see a preview." />;
  if (found.kind === "down") return <Message title="Preview is taking a break" text="Make a small change or reload in a moment." />;

  const page = findPage(found.site, (slug ?? []).join("/"));
  if (!page) return <Message title="This page is hidden" text="Show the page to see it here. Visitors can't see hidden pages." />;

  return renderTemplate(found.site, page);
}
