import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/bookings/BookingForm";
import type { BookingFormData } from "@/lib/bookings";
import { laravel } from "@/lib/server/laravel";

type Props = { params: Promise<{ slug: string }> };

async function getForm(slug: string): Promise<BookingFormData | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  try {
    const res = await laravel(`/shops/${slug}/booking-form`);
    if (!res.ok) return null;
    return ((await res.json()) as { data: BookingFormData }).data;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getForm((await params).slug);
  return {
    title: data ? `Book ${data.shop.name}` : "Not found",
    robots: { index: false, follow: true },
  };
}

/** Send a booking request to an artisan. */
export default async function BookPage({ params }: Props) {
  const { slug } = await params;
  const data = await getForm(slug);
  if (!data) notFound();
  const place = [data.shop.city, data.shop.state].filter(Boolean).join(", ");

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-0 sm:py-10">
      <Link href={`/shops/${data.shop.slug}`} className="text-sm text-muted hover:text-ink">
        ← Back to {data.shop.name}
      </Link>
      <div className="mt-4 flex items-center gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-sand">
          {data.shop.coverUrl ? <Image src={data.shop.coverUrl} alt="" fill sizes="64px" className="object-cover" /> : null}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Book</p>
          <h1 className="truncate text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{data.shop.name}</h1>
          <p className="truncate text-sm text-muted">
            {data.trades.map((t) => t.name).join(", ")}
            {place ? ` · ${place}` : ""}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <BookingForm data={data} />
      </div>
    </div>
  );
}
