import type { Metadata } from "next";
import { EarningsPanel } from "@/components/website/EarningsPanel";

export const metadata: Metadata = {
  title: "Website earnings",
  robots: { index: false, follow: false },
};

export default function WebsiteEarningsPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <EarningsPanel />
    </div>
  );
}
