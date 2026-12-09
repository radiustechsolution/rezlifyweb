import type { Metadata } from "next";
import { GalleriesWorkspace } from "@/components/website/GalleriesWorkspace";

export const metadata: Metadata = {
  title: "Client galleries",
  robots: { index: false, follow: false },
};

export default function WebsiteGalleriesPage() {
  return <GalleriesWorkspace />;
}
