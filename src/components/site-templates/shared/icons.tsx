import type { ReactNode } from "react";

/**
 * The icons an owner can put on a step or a number. Drawn as simple outlines on a 24 by 24 grid, so they
 * take the colour of the text around them. The owner's choice is stored as the icon's key, e.g. "truck".
 */
export const ICONS: Record<string, { label: string; shape: ReactNode }> = {
  check: { label: "Tick", shape: <path d="M20 6 9 17l-5-5" /> },
  star: { label: "Star", shape: <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /> },
  heart: { label: "Heart", shape: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /> },
  phone: { label: "Phone", shape: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /> },
  chat: { label: "Message", shape: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /> },
  mail: { label: "Email", shape: <><path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" /><path d="m22 6-10 7L2 6" /></> },
  clock: { label: "Clock", shape: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></> },
  calendar: { label: "Calendar", shape: <><path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M16 2v4M8 2v4M3 10h18" /></> },
  pin: { label: "Place", shape: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></> },
  truck: { label: "Delivery", shape: <><path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></> },
  box: { label: "Parcel", shape: <><path d="M21 8 12 3 3 8v8l9 5 9-5z" /><path d="m3 8 9 5 9-5M12 13v8" /></> },
  cart: { label: "Basket", shape: <><path d="M3 3h2l2.7 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L22 7H6" /><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /></> },
  card: { label: "Payment", shape: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></> },
  shield: { label: "Safe", shape: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /> },
  sparkle: { label: "Sparkle", shape: <><path d="m12 3 1.9 5.6 5.6 1.9-5.6 1.9L12 18l-1.9-5.6-5.6-1.9 5.6-1.9z" /><path d="M19 3v4M21 5h-4" /></> },
  tool: { label: "Repair", shape: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z" /> },
  scissors: { label: "Scissors", shape: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" /></> },
  home: { label: "Home", shape: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M10 20v-6h4v6" /></> },
  user: { label: "Person", shape: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></> },
  users: { label: "People", shape: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></> },
  gift: { label: "Gift", shape: <><path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7" /><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" /></> },
  thumbs: { label: "Thumbs up", shape: <><path d="M2 11h5v11H2z" /><path d="m7 11 4-9a3 3 0 0 1 3 3v4h6a2 2 0 0 1 2 2.3l-1.4 8a2 2 0 0 1-2 1.7H7" /></> },
  award: { label: "Award", shape: <><circle cx="12" cy="8" r="6" /><path d="M8.2 13.9 7 23l5-3 5 3-1.2-9.1" /></> },
  leaf: { label: "Fresh", shape: <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.9-5.5 5-6.5" /> },
  bolt: { label: "Fast", shape: <path d="M13 2 3 14h9l-1 8 10-12h-9z" /> },
  camera: { label: "Camera", shape: <><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></> },
  book: { label: "Book", shape: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></> },
  smile: { label: "Smile", shape: <><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" /></> },
};

export const ICON_KEYS = Object.keys(ICONS);

export const isIconKey = (value: unknown): value is string => typeof value === "string" && Object.prototype.hasOwnProperty.call(ICONS, value);

/** One icon. Draws nothing when the key is not one of ours. */
export function Icon({ name, className, size = 22 }: { name: unknown; className?: string; size?: number }) {
  if (!isIconKey(name)) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {ICONS[name].shape}
    </svg>
  );
}
