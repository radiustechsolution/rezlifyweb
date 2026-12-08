import type { Metadata } from "next";
import { WebsitesList } from "@/components/website/WebsitesList";

export const metadata: Metadata = {
  title: "Your websites",
  robots: { index: false, follow: false },
};

export default function WebsitesPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <WebsitesList />
    </div>
  );
}
