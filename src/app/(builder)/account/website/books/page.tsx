import type { Metadata } from "next";
import { BookWorkspace } from "@/components/website/book/BookWorkspace";

export const metadata: Metadata = {
  title: "Books",
  robots: { index: false, follow: false },
};

export default function WebsiteBooksPage() {
  return <BookWorkspace />;
}
