import type { Metadata } from "next";
import { studioMetadata } from "@/lib/studio-seo";
import { StudioDashboard } from "@/components/studio/StudioDashboard";

export const metadata: Metadata = {
  ...studioMetadata("/"),
};

export default function StudioPage() {
  return <StudioDashboard />;
}
