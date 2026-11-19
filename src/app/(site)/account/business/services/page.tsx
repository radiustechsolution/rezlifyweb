import type { Metadata } from "next";
import { ServicesForm } from "@/components/business/ServicesForm";

export const metadata: Metadata = {
  title: "Offer services",
  robots: { index: false, follow: false },
};

export default function ServicesPage() {
  return <ServicesForm />;
}
