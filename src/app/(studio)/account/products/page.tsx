import type { Metadata } from "next";
import { ProductLibrary } from "@/components/studio/ProductLibrary";

export const metadata: Metadata = {
  title: "Products",
  robots: { index: false, follow: false },
};

export default function ProductsStudioPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <ProductLibrary />
    </div>
  );
}
