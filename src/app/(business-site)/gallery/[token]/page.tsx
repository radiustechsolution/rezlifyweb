import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GalleryView } from "@/components/gallery/GalleryView";
import { PinGate } from "@/components/gallery/PinGate";
import { getGallery } from "@/lib/server/galleries";

/**
 * A private client gallery, opened by its link: name.rezlify.com/gallery/{code}.
 * Never listed or indexed. src/proxy.ts lets this path through on business addresses.
 * Behind a PIN it shows the PIN screen first; after its expiry day it says so.
 */

type Props = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const found = await getGallery(token);
  const title = found.kind === "gallery" ? `${found.gallery.title} · ${found.gallery.site.title}` : "Private gallery";
  return { title: { absolute: title }, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function GalleryPage({ params }: Props) {
  const { token } = await params;
  const found = await getGallery(token);

  if (found.kind === "missing") notFound();
  if (found.kind === "locked") return <PinGate token={token} siteTitle={found.siteTitle} />;
  if (found.kind === "expired") {
    return (
      <main className="flex min-h-dvh items-center justify-center px-6 text-center">
        <div className="max-w-sm">
          <p className="text-lg font-extrabold">This gallery has expired</p>
          <p className="mt-1 text-sm text-muted">The photographer set an end date for this link, and it has passed. Ask them to send you a new one.</p>
        </div>
      </main>
    );
  }
  if (found.kind === "down") {
    return (
      <main className="flex min-h-dvh items-center justify-center px-6 text-center">
        <div>
          <p className="text-lg font-extrabold">This gallery is taking a break</p>
          <p className="mt-1 text-sm text-muted">Please try again in a minute.</p>
        </div>
      </main>
    );
  }

  return <GalleryView gallery={found.gallery} />;
}
