import type { Metadata } from "next";
import { BusinessEdit } from "@/components/business/BusinessEdit";

export const metadata: Metadata = {
  title: "Edit your business",
  robots: { index: false, follow: false },
};

export default function EditBusinessPage() {
  return <BusinessEdit />;
}
