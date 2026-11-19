/** A small filled star (stars = paid jobs customers were happy with). */
export function Star({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2.8l2.83 5.74 6.33.92-4.58 4.47 1.08 6.3L12 17.26l-5.66 2.97 1.08-6.3L2.84 9.46l6.33-.92L12 2.8z" />
    </svg>
  );
}

/** A trophy, for rankings. */
export function Trophy({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" />
      <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
    </svg>
  );
}
