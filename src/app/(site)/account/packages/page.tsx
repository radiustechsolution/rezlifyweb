import type { Metadata } from "next";
import { PackageManager } from "@/components/packages/PackageManager";

export const metadata: Metadata = {
  title: "Your packages",
  robots: { index: false, follow: false },
};

export default function PackagesPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <PackageManager />
    </div>
  );
}
