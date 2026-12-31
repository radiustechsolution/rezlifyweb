import type { Metadata } from "next";
import { Suspense } from "react";
import { ManageCode } from "@/components/hosting/ManageCode";

export const metadata: Metadata = {
  title: "Your website",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense>
      <ManageCode />
    </Suspense>
  );
}
