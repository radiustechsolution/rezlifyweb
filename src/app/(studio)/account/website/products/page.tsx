import type { Metadata } from "next";
import { ProductManager } from "@/components/website/ProductManager";

export const metadata: Metadata = {
  title: "Your products",
  robots: { index: false, follow: false },
};

export default function WebsiteProductsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <ProductManager />
    </div>
  );
}
