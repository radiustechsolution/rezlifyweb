import type { Metadata } from "next";
import { GalleriesPanel } from "@/components/website/GalleriesPanel";

export const metadata: Metadata = {
  title: "Client galleries",
  robots: { index: false, follow: false },
};

export default function WebsiteGalleriesPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <GalleriesPanel />
    </div>
  );
}
