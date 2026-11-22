import type { Metadata } from "next";
import { SiteBuilder } from "@/components/sites/SiteBuilder";

export const metadata: Metadata = {
  title: "Your business webpage",
  robots: { index: false, follow: false },
};

export default function WebsitePage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <SiteBuilder />
    </div>
  );
}
