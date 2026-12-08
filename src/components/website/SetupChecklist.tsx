import { cn } from "@/lib/utils";
import type { JumpTarget, SiteProgress } from "@/lib/site-checklist";

/**
 * Three things a new website still needs: photos, real words in place of the [brackets], and publishing.
 * It goes away once all three are done.
 */
export function SetupChecklist({ progress, onJump, compact = false }: { progress: SiteProgress; onJump: (target: JumpTarget) => void; compact?: boolean }) {
  const steps = [
    {
      done: progress.emptyPhotos === 0,
      title: "Add your photos",
      next: progress.firstEmptyPhoto,
      nextLabel: "Take me to the next photo spot",
      hint: progress.emptyPhotos === 0 ? "Every photo spot is filled." : `${progress.emptyPhotos} photo ${progress.emptyPhotos === 1 ? "spot is" : "spots are"} still empty. Open a section and press its photo button.`,
    },
    {
      done: progress.placeholders === 0,
      title: "Replace the [bracketed] words",
      next: progress.firstPlaceholder,
      nextLabel: "Take me to the next one",
      hint: progress.placeholders === 0 ? "No starter words left." : `${progress.placeholders} ${progress.placeholders === 1 ? "piece of text still has" : "pieces of text still have"} [brackets]. Write your own in their place.`,
    },
    {
      done: progress.published,
      title: "Publish your website",
      next: null as JumpTarget | null,
      nextLabel: "",
      hint: progress.published ? "Your website is live." : "Press “Publish website” when you are happy. You can change things any time after.",
    },
  ];

  if (steps.every((s) => s.done)) return null;
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <section aria-label="Getting your website ready" className={cn("rounded-[14px] border border-line-strong bg-card p-4", !compact && "mt-5")}>
      <h2 className="m-0 text-sm font-bold uppercase tracking-wide text-muted">Getting your website ready</h2>
      <div className="mt-2 flex items-center gap-2" aria-hidden="true">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand"><span className="block h-full rounded-full bg-brand-500 transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></span>
        <span className="text-[12px] font-semibold text-muted">{doneCount} of {steps.length}</span>
      </div>
      <ol className={cn("m-0 mt-3 grid list-none gap-3 p-0", !compact && "md:grid-cols-3")}>
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span aria-hidden="true" className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-extrabold", s.done ? "bg-brand-500 text-white" : "border border-line-strong text-muted")}>
              {s.done ? "✓" : i + 1}
            </span>
            <div className="min-w-0">
              <p className={cn("m-0 text-sm font-semibold", s.done && "text-muted line-through")}>{s.title}</p>
              <p className={cn("m-0 mt-0.5 text-[13px] leading-[1.5] text-muted", compact && "sr-only")}>{s.hint}</p>
              {!s.done && s.next && (
                <button type="button" onClick={() => onJump(s.next!)} className="mt-1.5 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold underline underline-offset-2">
                  {s.nextLabel}
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
