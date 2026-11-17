import type { Metadata } from "next";
import { AccountHub } from "@/components/account/AccountHub";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <div className="container-x py-5 sm:py-10">
      <AccountHub />
    </div>
  );
}
