import type { Metadata } from "next";
import { VideoWorkspace } from "@/components/website/video/VideoWorkspace";

export const metadata: Metadata = {
  title: "Videos",
  robots: { index: false, follow: false },
};

export default function WebsiteVideosPage() {
  return <VideoWorkspace />;
}
