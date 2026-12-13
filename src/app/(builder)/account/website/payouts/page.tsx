import type { Metadata } from "next";
import { PayoutAccount } from "@/components/website/PayoutAccount";

export const metadata: Metadata = {
  title: "Get paid",
  robots: { index: false, follow: false },
};

export default function WebsitePayoutsPage() {
  return <PayoutAccount />;
}
