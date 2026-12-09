import type { Metadata } from "next";
import { EnquiriesPanel } from "@/components/website/EnquiriesPanel";

export const metadata: Metadata = {
  title: "Website enquiries",
  robots: { index: false, follow: false },
};

export default function WebsiteEnquiriesPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <EnquiriesPanel />
    </div>
  );
}
