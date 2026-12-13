import type { Metadata } from "next";
import { AudioWorkspace } from "@/components/website/AudioWorkspace";

export const metadata: Metadata = {
  title: "Audio library",
  robots: { index: false, follow: false },
};

export default function WebsiteAudioPage() {
  return <AudioWorkspace />;
}
