import type { Metadata } from "next";
import { NewWebsite } from "@/components/website/NewWebsite";

export const metadata: Metadata = {
  title: "New website",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <NewWebsite />
    </div>
  );
}
