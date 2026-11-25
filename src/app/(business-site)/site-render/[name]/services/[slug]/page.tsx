import type { Metadata } from "next";
import { SvcRoute, svcMetadata } from "@/components/sites/SvcRoute";

/** name.rezlify.com/services/{slug}: one service on a Services template website (src/proxy.ts maps it here). */

type Props = { params: Promise<{ name: string; slug: string }>; searchParams: Promise<{ preview?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { name, slug } = await params;
  const { preview } = await searchParams;
  return svcMetadata(name, preview ?? null, "service", slug);
}

export default async function Page({ params, searchParams }: Props) {
  const { name, slug } = await params;
  const { preview } = await searchParams;
  return <SvcRoute name={name} preview={preview ?? null} kind="service" slug={slug} />;
}
