import { cn } from "@/lib/utils";

/**
 * The slim bar on a draft: who can see it and what visitors see instead.
 *   owner     signed in: their own draft (the live page, if any, shows the approved version)
 *   shared    opened with a 15-minute preview link
 */
export function PreviewBar({ who, isLive, builderUrl }: { who: "owner" | "shared"; isLive: boolean; builderUrl: string }) {
  const text =
    who === "shared"
      ? "Preview: this page isn't published yet. The link works for 15 minutes."
      : isLive
        ? "You're seeing your latest draft. Visitors see the approved version until we check your changes."
        : "Preview: only you can see this. Send it for review in your builder; once approved and paid, it goes live.";

  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-[#141917] px-4 py-2 text-center text-xs font-medium text-white")}>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden />
        {text}
      </span>
      {who === "owner" ? (
        <a href={builderUrl} className="font-semibold underline underline-offset-2">
          Open builder
        </a>
      ) : null}
    </div>
  );
}
