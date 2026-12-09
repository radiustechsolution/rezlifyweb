import type { Metadata } from "next";
import { StudioHome } from "@/components/studio/StudioHome";

export const metadata: Metadata = {
  title: "Rezlify Studio",
  robots: { index: false, follow: false },
};

export default function StudioPage() {
  return <StudioHome />;
}
