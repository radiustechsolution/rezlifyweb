import { cn } from "@/lib/utils";

/** Scales of justice. */
export function ScalesIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v17M8 20h8M4.5 7h15M12 5l-7.5 2M12 5l7.5 2" />
      <path d="m4.5 7-2.5 6a2.6 2.6 0 0 0 5 0z" />
      <path d="m19.5 7-2.5 6a2.6 2.6 0 0 0 5 0z" />
    </svg>
  );
}

/** "Verified lawyer": our team checked their enrolment and call to the bar. */
export function VerifiedLawyer({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
        light ? "bg-white/15 text-white" : "bg-[#F4EEE4] text-[#7A5230]",
        className,
      )}
      title="Our team checked their Supreme Court enrolment and call to the bar"
    >
      <svg viewBox="0 0 20 20" className="h-3 w-3" aria-hidden>
        <path d="M10 1.5 17 4v5.1c0 4.3-3 7.6-7 8.9-4-1.3-7-4.6-7-8.9V4l7-2.5Z" fill="currentColor" />
        <path d="m6.8 9.9 2.2 2.2 4.3-4.4" fill="none" stroke={light ? "#2b2b2b" : "#fff"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Verified lawyer
    </span>
  );
}

/** Call, WhatsApp and email buttons. */
export function ContactButtons({ phone, whatsapp, email, name, compact = false }: { phone: string | null; whatsapp: string | null; email: string | null; name: string; compact?: boolean }) {
  const base = compact
    ? "inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold"
    : "inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-semibold";
  const hello = encodeURIComponent(`Hello ${name}, I found you on Rezlify and would like to ask about a legal matter.`);

  return (
    <div className="flex gap-2">
      {phone ? (
        <a href={`tel:${phone}`} className={cn(base, "bg-ink text-white hover:bg-ink-3")}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden>
            <path d="M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1L6.6 10.8Z" />
          </svg>
          Call
        </a>
      ) : null}
      {whatsapp ? (
        <a href={`https://wa.me/${whatsapp}?text=${hello}`} target="_blank" rel="noopener noreferrer" className={cn(base, "bg-[#1FA855] text-white hover:bg-[#178C46]")}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
          </svg>
          WhatsApp
        </a>
      ) : null}
      {email ? (
        <a href={`mailto:${email}`} className={cn(base, "border border-line-strong bg-card hover:bg-sand")} aria-label={`Email ${name}`}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
          </svg>
          {compact ? "" : "Email"}
        </a>
      ) : null}
    </div>
  );
}
