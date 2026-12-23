import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PublicEvent } from "@/components/events/PublicEvent";
import { getEvent } from "@/lib/server/events";
import { plain } from "@/lib/rich-text";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event || event === "down") return { title: "Event", robots: { index: false } };
  const description = event.subtitle || ((event.description ? plain(event.description).slice(0, 160) : null) ?? (event.kind === "event" ? `Register for ${event.title}.` : event.title));
  return {
    title: event.title,
    description,
    alternates: { canonical: `/e/${event.slug}` },
    // Forms are for the people who were sent the link.
    robots: event.kind === "form" ? { index: false, follow: false } : undefined,
    openGraph: { title: event.title, description, ...(event.bannerUrl ? { images: [event.bannerUrl] } : {}) },
  };
}

export default async function EventPage({ params, searchParams }: Props) {
  const event = await getEvent((await params).slug);
  if (event === null) notFound();
  if (event === "down") return <p className="p-16 text-center">We can&apos;t open this page right now. Please try again in a moment.</p>;
  if (event.kind === "flyer") redirect(`/e/${event.slug}/flyer`);
  const t = (await searchParams).t;
  return <PublicEvent event={event} code={t && /^[A-Za-z0-9]{10}$/.test(t) ? t : null} />;
}
