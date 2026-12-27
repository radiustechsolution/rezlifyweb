import type { Metadata } from "next";
import { TeamPanel } from "@/components/studio/TeamPanel";

export const metadata: Metadata = {
  title: "Team",
  robots: { index: false, follow: false },
};

export default function TeamStudioPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <TeamPanel />
    </div>
  );
}
