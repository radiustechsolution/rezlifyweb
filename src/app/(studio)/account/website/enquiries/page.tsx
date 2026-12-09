import type { Metadata } from "next";
import { EnquiriesPanel } from "@/components/website/EnquiriesPanel";

export const metadata: Metadata = {
  title: "Website enquiries",
  robots: { index: false, follow: false },
};

export default function WebsiteEnquiriesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <EnquiriesPanel />
    </div>
  );
}
