import type { Metadata } from "next";
import { EarningsPanel } from "@/components/website/EarningsPanel";

export const metadata: Metadata = {
  title: "Website earnings",
  robots: { index: false, follow: false },
};

export default function WebsiteEarningsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <EarningsPanel />
    </div>
  );
}
