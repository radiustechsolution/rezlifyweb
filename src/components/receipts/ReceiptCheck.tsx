import { QrCode } from "@/components/ui/QrCode";
import { verifyHost } from "@/lib/receipts";

/** The QR and code at the bottom of every receipt, so anyone can check it's real. */
export function ReceiptCheck({ reference, code, url }: { reference: string; code: string; url: string }) {
  return (
    <section className="flex items-center gap-4 border-t border-dashed border-line-strong px-5 py-4">
      <QrCode value={url} label={`QR code to check receipt ${reference}`} className="h-24 w-24 shrink-0" />
      <div className="min-w-0 text-xs leading-relaxed text-muted">
        <p className="text-sm font-bold text-ink">Check this receipt is real</p>
        <p className="mt-0.5">Scan the code, or go to {verifyHost(url)}/receipts and enter:</p>
        <p className="mt-1 break-all font-mono text-[13px] font-semibold tracking-wide text-ink">{code}</p>
      </div>
    </section>
  );
}
