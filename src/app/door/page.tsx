import type { Metadata } from "next";
import { DoorScanner } from "@/components/events/DoorScanner";

export const metadata: Metadata = {
  title: "Door check-in",
  robots: { index: false, follow: false },
};

export default function DoorPage() {
  return <DoorScanner />;
}
