import type { Metadata } from "next";
import { WebsiteBuilder } from "@/components/website/WebsiteBuilder";

export const metadata: Metadata = {
  title: "Your website",
  robots: { index: false, follow: false },
};

export default function WebsitePage() {
  return (
    <div className="px-4 py-5 sm:px-6 sm:py-8">
      <WebsiteBuilder />
    </div>
  );
}
