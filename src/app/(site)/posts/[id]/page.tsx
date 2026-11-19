import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostView } from "@/components/feed/PostView";
import { getFeatures } from "@/lib/server/features";

export const metadata: Metadata = {
  title: "Post · Rezlify",
  robots: { index: false, follow: true },
};

type Props = { params: Promise<{ id: string }> };

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9A-Za-z]{26}$/.test(id) || !(await getFeatures()).feed) notFound();

  return (
    <div className="container-x py-5 sm:py-8">
      <PostView id={id} />
    </div>
  );
}
