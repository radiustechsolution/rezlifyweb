import type { Metadata } from "next";
import { WebsiteBuilder } from "@/components/website/WebsiteBuilder";

export const metadata: Metadata = {
  title: "Your website",
  robots: { index: false, follow: false },
};

export default function WebsitePage() {
  return <WebsiteBuilder />;
}
