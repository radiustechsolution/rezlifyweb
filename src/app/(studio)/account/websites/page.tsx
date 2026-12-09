import type { Metadata } from "next";
import { WebsitesList } from "@/components/website/WebsitesList";

export const metadata: Metadata = {
  title: "Your websites",
  robots: { index: false, follow: false },
};

export default function WebsitesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <WebsitesList />
    </div>
  );
}
