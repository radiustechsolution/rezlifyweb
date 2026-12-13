import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookEditor } from "@/components/website/book/BookEditor";

export const metadata: Metadata = {
  title: "Book",
  robots: { index: false, follow: false },
};

export default async function WebsiteBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) notFound();
  return <BookEditor id={Number(id)} />;
}
