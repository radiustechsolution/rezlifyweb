const PATHS = {
  code: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  upload: "M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3",
  github: "M6 7v10M18 9c0 5-7 4-11 7M8 5a2 2 0 11-4 0 2 2 0 014 0zM8 19a2 2 0 11-4 0 2 2 0 014 0zM20 7a2 2 0 11-4 0 2 2 0 014 0z",
  connect: "M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4",
};

export function HostingIcon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-[18px] shrink-0">
      <path d={PATHS[name]} />
    </svg>
  );
}
