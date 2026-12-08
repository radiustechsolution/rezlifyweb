import type { Metadata } from "next";
import { OrderManager } from "@/components/website/OrderManager";

export const metadata: Metadata = {
  title: "Website orders",
  robots: { index: false, follow: false },
};

export default function WebsiteOrdersPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <OrderManager />
    </div>
  );
}
