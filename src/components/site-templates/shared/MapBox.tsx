import { cn } from "@/lib/utils";

/** A live map of the business address. With no address yet, a placeholder where it will go. */
export function MapBox({ address, className, height }: { address?: string | null; className?: string; height: string }) {
  const where = address?.trim();
  return (
    <div className={cn("an-ph relative isolate overflow-hidden", className)} style={{ height }}>
      {where ? (
        <>
          <iframe
            title={`Map of ${where}`}
            src={`https://www.google.com/maps?q=${encodeURIComponent(where)}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="absolute inset-0 size-full border-0"
          />
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 left-3 rounded-full px-4 py-2 text-[13px] font-bold no-underline shadow-md"
            style={{ background: "var(--an-btn)", color: "var(--an-btnt)" }}
          >
            Open in Maps ↗
          </a>
        </>
      ) : (
        <span>Your address will show here</span>
      )}
    </div>
  );
}
