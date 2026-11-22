import type { Metadata } from "next";
import { MeetingsHome } from "@/components/meetings/MeetingsHome";

export const metadata: Metadata = { title: "Video meetings", robots: { index: false, follow: false } };

export default function MeetPage() {
  return (
    // Edge to edge: the page is one full-width section.
    <MeetingsHome />
  );
}
