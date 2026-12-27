import type { ReactNode } from "react";

const PATHS: Record<string, ReactNode> = {
  ticket: <path d="M4 7h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4zM14 8v2M14 14v2" />,
  home: <path d="M4 11l8-7 8 7M6 10v10h12V10" />,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0111 0M16 6.2a3 3 0 010 5.6M17.5 14.5a5 5 0 013 4.5" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3.6 9h16.8M3.6 15h16.8M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3" /></>,
  photo: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 16l4.5-4.5 4 4 3-3L20 17M15 9.5h.01" /></>,
  video: <><rect x="3" y="7" width="12" height="10" rx="2" /><path d="M15 11l6-3v8l-6-3" /></>,
  mic: <><rect x="9" y="4" width="6" height="9" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" /></>,
  book: <path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11" />,
  bag: <path d="M5 8h14l-1 12H6zM9 8a3 3 0 016 0" />,
  mail: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 7l9 7 9-7" /></>,
  wallet: <path d="M4 7h15v12H4zM4 7l12-3v3M16 13h3" />,
  tag: <path d="M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01" />,
  moon: <path d="M20 14A8 8 0 0110 4a8 8 0 1010 10z" />,
  sun: <path d="M12 8a4 4 0 100 8 4 4 0 000-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" />,
  arrow: <path d="M7 17L17 7M8 7h9v9" />,
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="M6 9l6 6 6-6" />,
  spark: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z" />,
};

/** The small line pictures of the Studio: one stroke weight, they follow the text colour in light and dark. */
export function StudioIcon({ name, className }: { name: keyof typeof PATHS | (string & {}); className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className ?? "size-5"} aria-hidden="true">
      {PATHS[name] ?? PATHS.spark}
    </svg>
  );
}
