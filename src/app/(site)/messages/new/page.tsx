import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SiteChatStart } from "@/components/chat/SiteChatStart";
import { getPublishedSite } from "@/lib/server/sites";

export const metadata: Metadata = { title: "Message a business", robots: { index: false, follow: false } };

/** Where a visitor from a business website lands to write to its owner: /messages/new?site=name. */
export default async function NewSiteChat({ searchParams }: { searchParams: Promise<{ site?: string }> }) {
  const { site } = await searchParams;
  const name = typeof site === "string" ? site.toLowerCase() : "";
  const found = await getPublishedSite(name);
  if (found.kind === "missing") notFound();
  if (found.kind === "moved") redirect(`/messages/new?site=${found.to}`);

  return <SiteChatStart name={name} title={found.kind === "site" ? found.site.title : name} />;
}
