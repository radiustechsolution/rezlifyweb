import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FlyerMaker } from "@/components/events/FlyerMaker";
import { getEvent } from "@/lib/server/events";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event || event === "down") return { title: "Flyer", robots: { index: false } };
  const title = `I’ll be at ${event.title}`;
  const description = "Add your photo and name, then share your flyer.";
  return { title, description, robots: { index: false }, openGraph: { title, description, ...(event.bannerUrl ? { images: [event.bannerUrl] } : {}) } };
}

export default async function FlyerPage({ params }: Props) {
  const event = await getEvent((await params).slug);
  if (event === null) notFound();
  if (event === "down") return <p className="p-16 text-center">We can&apos;t open this page right now. Please try again in a moment.</p>;
  if (!event.flyer) redirect(`/e/${event.slug}`);
  return <FlyerMaker event={event} />;
}
