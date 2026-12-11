import { useId } from "react";
import { site } from "@/lib/site";
import { MARK_CENTER, MARK_MINT, MARK_WHITE } from "./mark-paths";
import { cn } from "@/lib/utils";

type Tone = "light" | "dark";

/**
 * The mark: a white R and a mint leaf on a rounded badge that runs from deep green to near black.
 * Use tone="dark" on dark backgrounds (a faint light edge, so the badge stands out).
 * `loading` makes it breathe, for the loading screens.
 * The favicon, the share picture and the app icon are drawn from the same shapes (public/icon.svg).
 */
export function LogoMark({ className, tone = "light", title = site.name, loading = false }: { className?: string; tone?: Tone; title?: string; loading?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 1000 1000" className={cn("h-8 w-8 shrink-0", loading && "animate-pulse motion-reduce:animate-none", className)} role="img" aria-label={title}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0B5F3E" />
          <stop offset="1" stopColor="#110F10" />
        </linearGradient>
      </defs>
      <rect width="1000" height="1000" rx="210" fill={`url(#${id})`} />
      {tone === "dark" && <rect x="6" y="6" width="988" height="988" rx="204" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="12" />}
      <g transform={`translate(500 500) scale(1.12) translate(${-MARK_CENTER.x} ${-MARK_CENTER.y})`}>
        <path fill="#ffffff" fillRule="evenodd" d={MARK_WHITE} />
        <path fill="#1DCF9F" d={MARK_MINT} />
      </g>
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
