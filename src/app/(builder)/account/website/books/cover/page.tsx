import type { Metadata } from "next";
import { CoverStudio } from "@/components/website/book/CoverStudio";

export const metadata: Metadata = {
  title: "Book cover designer",
  robots: { index: false, follow: false },
};

export default function BookCoverPage() {
  return <CoverStudio />;
}
