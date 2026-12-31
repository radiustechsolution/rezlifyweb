import type { Metadata } from "next";
import { Suspense } from "react";
import { PublishCode } from "@/components/hosting/PublishCode";

export const metadata: Metadata = {
  title: "Bring your own code",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense>
      <PublishCode />
    </Suspense>
  );
}
