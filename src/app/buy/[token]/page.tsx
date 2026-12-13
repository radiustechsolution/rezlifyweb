import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BuyBook } from "@/components/website/book/BuyBook";

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ paid?: string }> };

export const metadata: Metadata = { title: "Buy this book", robots: { index: false, follow: false } };

export default async function BuyPage({ params, searchParams }: Props) {
  const { token } = await params;
  if (!/^[a-z0-9]{10}$/.test(token)) notFound();
  const { paid } = await searchParams;
  return <BuyBook token={token} paid={paid && /^BS-[A-Z0-9]{12}$/.test(paid) ? paid : null} />;
}
