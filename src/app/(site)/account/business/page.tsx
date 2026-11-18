import type { Metadata } from "next";
import { BusinessAccount } from "@/components/business/BusinessAccount";

export const metadata: Metadata = {
  title: "Business account",
  robots: { index: false, follow: false },
};

export default function BusinessPage() {
  return (
    <BusinessAccount />
  );
}
