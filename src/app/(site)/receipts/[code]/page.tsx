import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { VerifyForm } from "@/components/receipts/VerifyForm";
import { naira, statusLabel } from "@/lib/bookings";
import { orderStatusLabel, type VerifiedReceipt } from "@/lib/receipts";
import { clientIp, laravel } from "@/lib/server/laravel";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Receipt check · Rezlify",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ code: string }> };

type Outcome = { kind: "real"; receipt: VerifiedReceipt } | { kind: "fake" } | { kind: "down" };

const day = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

async function check(code: string): Promise<Outcome> {
  if (!/^[0-9A-Za-z-]{8,40}$/.test(code)) return { kind: "fake" };
  try {
    const res = await laravel(`/receipts/${encodeURIComponent(code)}`, { ip: clientIp(await headers()) });
    if (res.status === 404) return { kind: "fake" };
    const body = (await res.json().catch(() => ({}))) as { data?: VerifiedReceipt };
    return res.ok && body.data ? { kind: "real", receipt: body.data } : { kind: "down" };
  } catch {
    return { kind: "down" };
  }
}

/** What someone sees after scanning a receipt's QR code. */
export default async function ReceiptCheckPage({ params }: Props) {
  const { code } = await params;
  const outcome = await check(code);

  return (
    <div className="container-x py-8 sm:py-14">
      <div className="mx-auto max-w-md">
        {outcome.kind === "real" ? <Real r={outcome.receipt} /> : outcome.kind === "fake" ? <Fake code={code} /> : <Down />}
        <p className="mt-6 text-center text-sm">
          <Link href="/receipts" className="font-semibold text-muted underline underline-offset-4 hover:text-ink">
            Check another receipt
          </Link>
        </p>
      </div>
    </div>
  );
}

function Real({ r }: { r: VerifiedReceipt }) {
  const status = r.kind === "booking" ? statusLabel[r.status] : orderStatusLabel[r.status];
  const refundedAll = r.refunded !== null && r.refunded >= r.paid;
  const link = (name: string | null, href: string | null) =>
    href ? (
      <Link href={href} className="underline underline-offset-4">
        {name}
      </Link>
    ) : (
      name ?? ""
    );

  return (
    <article className="overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
      <header className="flex items-center gap-3 bg-primary-soft px-5 py-4 text-brand-700">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/70" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        <div>
          <h1 className="text-lg font-extrabold leading-tight">Real Rezlify receipt</h1>
          <p className="text-sm">Checked {day.format(new Date(r.checkedAt))}</p>
        </div>
      </header>

      <div className="px-5 py-5">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">{r.kind === "booking" ? "Artisan booking" : "Buy now order"} · paid through Rezlify</p>
        <p className={cn("mt-0.5 text-3xl font-extrabold tabular-nums", refundedAll && "text-muted line-through")}>{naira(r.paid)}</p>
        <p className="mt-1 text-sm text-muted">
          {r.reference} ·{" "}
          <span className={cn("font-semibold", status?.tone === "good" ? "text-brand-700" : status?.tone === "off" ? "text-danger-600" : "text-ink-3")}>
            {status?.text ?? r.status}
          </span>
        </p>

        <dl className="mt-5 space-y-2 border-t border-dashed border-line-strong pt-4 text-sm">
          {r.kind === "booking" ? (
            <>
              <Row label="Service" value={r.trade} />
              <Row label="Artisan" value={link(r.artisan.name, r.artisan.slug ? `/shops/${r.artisan.slug}` : null)} />
              {r.artisan.place ? <Row label="Location" value={r.artisan.place} /> : null}
              {r.customer ? <Row label="Customer" value={r.customer} /> : null}
            </>
          ) : (
            <>
              <Row label="Item" value={`${r.item ?? ""}${r.quantity > 1 ? ` × ${r.quantity}` : ""}`} />
              <Row label="Seller" value={link(r.seller.name, r.seller.shopSlug ? `/shops/${r.seller.shopSlug}` : null)} />
              {r.seller.place ? <Row label="Location" value={r.seller.place} /> : null}
              {r.buyer ? <Row label="Buyer" value={r.buyer} /> : null}
            </>
          )}
          {r.paidAt ? <Row label="Paid" value={day.format(new Date(r.paidAt))} /> : null}
          {r.completedAt ? <Row label="Completed" value={day.format(new Date(r.completedAt))} /> : null}
          {r.refunded ? (
            <Row
              label="Refunded"
              value={<span className="font-semibold text-danger-600">{`${naira(r.refunded)}${r.refundedAt ? `, ${day.format(new Date(r.refundedAt))}` : ""}`}</span>}
            />
          ) : null}
        </dl>
      </div>

      <footer className="border-t border-line bg-sand px-5 py-3 text-xs leading-relaxed text-muted">
        Make sure the amount, reference and dates match the receipt you were shown. If they don&apos;t, the receipt was changed.
      </footer>
    </article>
  );
}

function Fake({ code }: { code: string }) {
  return (
    <div className="rounded-[20px] border border-line bg-card p-6 shadow-[var(--shadow-card)]">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-50 text-danger-600" aria-hidden>
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="m7 7 10 10M17 7 7 17" />
        </svg>
      </span>
      <h1 className="mt-4 text-xl font-extrabold tracking-[-0.01em]">Not a real Rezlify receipt</h1>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">
        We have no paid receipt with this code. It may have been typed wrongly, or the receipt is fake. Don&apos;t release goods or money because of it.
      </p>
      <div className="mt-5 border-t border-line pt-5">
        <VerifyForm initial={code.toUpperCase().slice(0, 30)} compact />
      </div>
    </div>
  );
}

function Down() {
  return (
    <div className="rounded-[20px] border border-line bg-card p-6 text-center shadow-[var(--shadow-card)]">
      <h1 className="text-lg font-extrabold">We couldn&apos;t check right now</h1>
      <p className="mt-1.5 text-sm text-muted">Please try again in a minute.</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
