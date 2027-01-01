import type { Metadata, Viewport } from "next";
import { Help } from "@/components/rezai/Help";

export const metadata: Metadata = {
  title: { absolute: "Help | Rezlify AI" },
  description: "How to build, change and publish a website with Rezlify AI.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f6f8f8", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RezAiHelpPage() {
  return <Help />;
}
