import type { Metadata } from "next";
import { PublishManager } from "@/components/website/PublishManager";

export const metadata: Metadata = {
  title: "Renew and publish",
  robots: { index: false, follow: false },
};

export default function PublishPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <PublishManager />
    </div>
  );
}
