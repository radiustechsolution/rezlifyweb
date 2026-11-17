import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "@/components/ui/Badge";
import { VerifyFlow } from "@/components/verify/VerifyFlow";
import { laravel } from "@/lib/server/laravel";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Get verified",
  robots: { index: false, follow: false },
};

/** Admins open or pause verification in Admin → Settings. If we can't ask the API, treat it as paused. */
async function verificationOpen(): Promise<boolean> {
  try {
    const res = await laravel("/features");
    if (!res.ok) return false;
    return ((await res.json()) as { verification?: boolean }).verification === true;
  } catch {
    return false;
  }
}

/** Shown while seller verification is paused. */
function ComingSoon() {
  return (
    <section className="rounded-[20px] border border-line bg-card p-6 text-center shadow-[var(--shadow-card)] sm:p-10">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-brand-500">
        <ShieldCheck className="h-7 w-7" />
      </span>
      <h2 className="mt-5 text-xl font-extrabold tracking-[-0.01em]">Coming soon</h2>
      <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-muted">
        Our developers are working on seller verification and adding bank accounts. Once it&apos;s ready, you&apos;ll be
        able to verify your ID, get the green badge and take Buy now payments.
      </p>
      <p className="mx-auto mt-3 max-w-md text-sm text-muted">
        You can still post ads and chat with buyers on {site.name} in the meantime.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Link href="/sell" className="inline-flex h-12 items-center justify-center rounded-[10px] bg-ink px-6 text-[15px] font-semibold text-white hover:bg-ink-3">
          Post an ad
        </Link>
        <Link href="/account" className="inline-flex h-12 items-center justify-center rounded-[10px] border border-line-strong bg-card px-6 text-[15px] font-semibold hover:bg-paper">
          Back to account
        </Link>
      </div>
    </section>
  );
}

export default async function VerifyPage() {
  const open = await verificationOpen();

  return (
    <div className="container-x py-6 sm:py-10">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Get verified</h1>
        <p className="mt-1 text-sm text-muted">
          {open ? "Two quick steps. It takes about 2 minutes." : "Verify your ID and add your bank account to take Buy now payments."}
        </p>
        <div className="mt-6">{open ? <VerifyFlow /> : <ComingSoon />}</div>
      </div>
    </div>
  );
}
