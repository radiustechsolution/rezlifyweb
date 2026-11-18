import type { Metadata } from "next";
import { BusinessAccount } from "@/components/business/BusinessAccount";

export const metadata: Metadata = {
  title: "Business account",
  robots: { index: false, follow: false },
};

export default function BusinessPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <div className="mx-auto max-w-2xl">
        <BusinessAccount />
      </div>
    </div>
  );
}
