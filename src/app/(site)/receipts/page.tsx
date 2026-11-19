import type { Metadata } from "next";
import { VerifyForm } from "@/components/receipts/VerifyForm";

export const metadata: Metadata = {
  title: "Check a receipt · Rezlify",
  description: "Make sure a Rezlify receipt is real. Scan its QR code or enter the code printed under it.",
  alternates: { canonical: "/receipts" },
};

/** Check a receipt by typing the code under its QR. */
export default function ReceiptsPage() {
  return (
    <div className="container-x py-8 sm:py-14">
      <div className="mx-auto max-w-lg">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-subtle">Receipts</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">Check a Rezlify receipt</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
          Someone showed you a receipt for a payment on Rezlify? Scan its QR code with your phone camera, or enter the code printed under it.
        </p>
        <div className="mt-6 rounded-[20px] border border-line bg-card p-5 shadow-[var(--shadow-card)] sm:p-6">
          <VerifyForm />
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted">
          A real receipt shows the same amount, reference and dates here. If anything is different, or the code isn&apos;t found, don&apos;t rely on it.
        </p>
      </div>
    </div>
  );
}
