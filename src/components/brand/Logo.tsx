import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

type Tone = "light" | "dark";

/**
 * The mark: a bold R on a rounded green badge, with a lighter corner behind the leg.
 * Colours come from the theme. Use tone="dark" on dark backgrounds (a lighter badge, so it stands out).
 * `loading` makes it breathe, for the loading screens.
 * The favicon, the share picture and the app icon are drawn from the same shapes (public/icon.svg).
 */
export function LogoMark({ className, tone = "light", title = site.name, loading = false }: { className?: string; tone?: Tone; title?: string; loading?: boolean }) {
  const dark = tone === "dark";
  const badge = dark ? "var(--color-brand-400)" : "var(--color-primary)";
  const corner = dark ? "#5fb98a" : "var(--color-brand-400)";

  return (
    <svg viewBox="0 0 48 48" className={cn("h-8 w-8 shrink-0", loading && "animate-pulse motion-reduce:animate-none", className)} role="img" aria-label={title}>
      <rect width="48" height="48" rx="13" fill={badge} />
      <path d="M48 17V35A13 13 0 0 1 35 48H17Z" fill={corner} />
      <path
        fill="#ffffff"
        fillRule="evenodd"
        d="M14 11H26.500A8.500 8.500 0 0 1 26.500 28H20V37H14ZM20 16.500V22.500H26.500A3 3 0 0 0 26.500 16.500Z"
      />
      <path fill="#ffffff" d="M22.500 28H29.500L36 37H29Z" />
    </svg>
  );
}

export function Logo({
  className,
  markClassName,
  tone = "light",
}: {
  className?: string;
  markClassName?: string;
  tone?: Tone;
}) {
  return (
    <span className={cn("group inline-flex items-center gap-2", className)}>
      <LogoMark className={markClassName} tone={tone} />
      <span
        className={cn(
          "text-[22px] font-extrabold leading-none tracking-[-0.03em]",
          tone === "dark" ? "text-white" : "text-ink",
        )}
      >
        {site.wordmark}
      </span>
    </span>
  );
}
