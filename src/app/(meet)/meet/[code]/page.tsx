import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MeetingPage } from "@/components/meetings/MeetingPage";

export const metadata: Metadata = { title: "Video meeting", robots: { index: false, follow: false } };

type Props = { params: Promise<{ code: string }> };

export default async function MeetingRoute({ params }: Props) {
  const { code } = await params;
  if (!/^[A-Za-z0-9]{6,12}$/.test(code)) notFound();
  return <MeetingPage code={code.toUpperCase()} />;
}
