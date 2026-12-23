import type { Metadata } from "next";
import { AttendingPanel } from "@/components/events/AttendingPanel";

export const metadata: Metadata = {
  title: "I Will Attend",
  robots: { index: false, follow: false },
};

export default function AttendingStudioPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <AttendingPanel />
    </div>
  );
}
