import type { Metadata } from "next";
import { SiteRequestsInbox } from "@/components/sites/SiteRequestsInbox";

export const metadata: Metadata = {
  title: "Requests from your website",
  robots: { index: false, follow: false },
};

export default function WebsiteRequestsPage() {
  return (
    <div className="container-x max-w-4xl py-6 sm:py-10">
      <SiteRequestsInbox />
    </div>
  );
}
