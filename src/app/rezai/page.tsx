import type { Metadata, Viewport } from "next";
import { RezAi } from "@/components/rezai/RezAi";

export const metadata: Metadata = {
  title: { absolute: "Rezlify AI: describe it, get a website" },
  description: "Say what you need and Rezlify AI builds the website. Change it by asking, then publish.",
  // Not announced yet: keep it out of search results for now.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f6f8f8", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RezAiPage() {
  return <RezAi />;
}
