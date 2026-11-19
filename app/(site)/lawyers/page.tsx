import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LawyerDirectory } from "@/components/lawyers/LawyerDirectory";
import { ScalesIcon } from "@/components/lawyers/LawyerParts";

export const metadata: Metadata = {
  title: "Find a lawyer · Rezlify",
  description: "Verified lawyers across Nigeria for property, business, family, employment and more. Contact them directly; Rezlify never charges you.",
  alternates: { canonical: "/lawyers" },
};

const points = [
  { title: "Checked by our team", body: "Supreme Court enrolment and call to the bar confirmed." },
  { title: "Free for you", body: "Contact lawyers directly. Rezlify never charges clients." },
  { title: "Near you or online", body: "Meet in person, or consult from anywhere in Nigeria." },
];

/** The Lawyers directory. */
export default function LawyersPage() {
  return (
    <div className="container-x py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/artisans" className="hover:text-ink">
          Hire
        </Link>
        <span aria-hidden> / </span>
        <Link href="/artisans?side=professionals" className="hover:text-ink">
          Professionals
        </Link>
      </nav>

      <div className="mt-3 overflow-hidden rounded-[24px] bg-[#2B2118] p-5 text-white sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#E9D8BE]">
            <ScalesIcon className="h-7 w-7" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-4xl">Find a lawyer</h1>
            <p className="mt-1.5 max-w-2xl text-sm text-white/75 sm:text-base">
              Verified lawyers for property, business, family, employment and more. Reach them directly by phone, WhatsApp or email.
            </p>
          </div>
        </div>
        <ul className="mt-6 grid gap-2.5 sm:grid-cols-3">
          {points.map((p) => (
            <li key={p.title} className="rounded-2xl bg-white/[0.07] px-4 py-3 ring-1 ring-white/10">
              <span className="block text-sm font-bold text-[#F3E6D2]">{p.title}</span>
              <span className="block text-xs leading-snug text-white/65">{p.body}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6">
        <Suspense fallback={null}>
          <LawyerDirectory />
        </Suspense>
      </div>

      <p className="mx-auto mt-10 max-w-2xl text-center text-xs leading-relaxed text-muted">
        Lawyers listed here pay Rezlify a flat fee to appear. Rezlify doesn&apos;t give legal advice, take part in your case, or share in any lawyer&apos;s fees. Agree the scope and fees with your lawyer directly.
      </p>
    </div>
  );
}
