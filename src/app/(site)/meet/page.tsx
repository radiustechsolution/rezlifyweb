import type { Metadata } from "next";
import { MeetingsHome } from "@/components/meetings/MeetingsHome";

export const metadata: Metadata = { title: "Video meetings", robots: { index: false, follow: false } };

export default function MeetPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <MeetingsHome />
    </div>
  );
}
