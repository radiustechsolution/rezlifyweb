"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { sectionName } from "@/lib/named-sections";
import type { MySite } from "@/lib/site-builder";
import { checkSite, type Finding, type Issue } from "@/lib/site-check";
import { siteProgress } from "@/lib/site-checklist";
import { studioHref } from "@/lib/studio-host";
import { sectionLabel } from "./builder/SectionEditor";

type Result = { kind: "checking" } | { kind: "issues"; issues: Issue[] } | { kind: "unread"; words: number };

/** How many of one kind of finding a place lists before it says how many more there are. */
const SHOWN = 2;

/** Photo boxes in a shop part belong to the products, which have their own page. */
const isShopPart = (issue: Issue) => issue.place.area === "section" && (issue.place.type === "products" || issue.place.type === "sale");

const SAMPLE_NOUNS: Record<string, [string, string]> = { sermons: ["message", "messages"], events: ["event", "events"], reviews: ["review", "reviews"], team: ["person", "people"], books: ["book", "books"] };

/** The sample rows look real, so it says plainly that they are not. */
function madeUp(count: number, type: string): string {
  const [one, many] = SAMPLE_NOUNS[type] ?? ["row", "rows"];
  return count === 1 ? `One ${one} here is a made-up sample. Put your own in its place, or hide this part.` : `${count} ${many} here are made-up samples. Put your own in their place, or hide this part.`;
}

function lines(issue: Issue): string[] {
  const findings = issue.findings;
  const out: string[] = [];
  const samples = findings.flatMap((f) => (f.kind === "sample" ? [f.text] : []));
  const photos = findings.filter((f) => f.kind === "photo").length;
  const links = [...new Set(findings.flatMap((f) => (f.kind === "link" ? [`“${f.label}” ${f.why}.`] : [])))];

  if (findings.some((f) => f.kind === "shop")) out.push("You have no products yet, so your shop stays hidden from visitors.");
  for (const f of findings) if (f.kind === "made-up") out.push(madeUp(f.count, f.type));
  if (samples.length) out.push(`Sample words still there: ${[...new Set(samples)].slice(0, SHOWN).join(", ")}${samples.length > SHOWN ? ` and ${samples.length - SHOWN} more` : ""}`);
  if (photos) out.push(isShopPart(issue) ? (photos === 1 ? "A product has no photo." : `${photos} products have no photo.`) : photos === 1 ? "An empty photo box." : `${photos} empty photo boxes.`);
  out.push(...links.slice(0, SHOWN));
  if (links.length > SHOWN) out.push(`${links.length - SHOWN} more links that go nowhere.`);

  return out;
}

/**
 * Stands between "Publish" and a live website. It looks at every page; when nothing is wrong it publishes straight away,
 * and otherwise it lists what a visitor would see, with a way to fix or hide each part. The owner can still publish.
 */
export function PublishCheck({ site, busy, onClose, onPublish, onFix, onHide }: {
  site: MySite;
  busy: boolean;
  onClose: () => void;
  onPublish: () => void;
  onFix: (issue: Issue) => void;
  onHide: (sectionIds: number[]) => void;
}) {
  const [result, setResult] = useState<Result>({ kind: "checking" });
  const first = useRef(true);
  const closeRef = useRef<HTMLButtonElement>(null);
  const publishRef = useRef(onPublish);
  publishRef.current = onPublish;

  useEffect(() => closeRef.current?.focus(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Looks again after anything changes, such as a part being hidden. It waits for a save that is still going.
  useEffect(() => {
    if (busy) return;
    const stop = new AbortController();
    const wait = window.setTimeout(() => {
      checkSite(site, stop.signal)
        .then((issues) => {
          if (stop.signal.aborted) return;
          const clean = issues.length === 0 && first.current;
          first.current = false;
          if (clean) publishRef.current();
          else setResult({ kind: "issues", issues });
        })
        .catch(() => {
          if (stop.signal.aborted) return;
          const words = siteProgress(site).placeholders;
          // The pages could not be looked at. Publishing still works, with the one check that needs no preview.
          if (words === 0 && first.current) publishRef.current();
          else setResult({ kind: "unread", words });
          first.current = false;
        });
    }, 300);
    return () => {
      stop.abort();
      window.clearTimeout(wait);
    };
  }, [site, busy]);

  const issues = result.kind === "issues" ? result.issues : [];
  const title = (issue: Issue): string => {
    const place = issue.place;
    if (place.area === "menu") return "Top menu";
    if (place.area === "footer") return "Bottom of the website";
    const section = site.pages.flatMap((p) => p.sections).find((s) => s.id === place.sectionId);
    const name = section ? sectionName(section, sectionLabel(section.type)) : sectionLabel(place.type);
    return `${issue.pageTitles[0]} · ${name}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 sm:items-center" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="check-title" className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-[22px] border border-line bg-card text-ink shadow-lift">
        <div className="shrink-0 px-5 pt-5 sm:px-6 sm:pt-6">
          <h2 id="check-title" className="m-0 text-[22px] font-extrabold tracking-[-0.02em]">
            {result.kind === "checking" ? "Checking your website…" : result.kind === "unread" ? "Before you publish" : issues.length ? "Before you publish" : "Everything looks ready"}
          </h2>
          <p className="m-0 mt-1 text-sm text-muted" role="status">
            {result.kind === "checking"
              ? "Looking at every page for sample words, empty photo boxes and links that go nowhere."
              : result.kind === "unread"
                ? result.words
                  ? `We couldn't look through your pages. ${result.words} ${result.words === 1 ? "piece of text still has" : "pieces of text still have"} [brackets] in it, and visitors would see them.`
                  : "We couldn't look through your pages. You can still publish."
                : issues.length
                  ? `Visitors would see ${issues.length === 1 ? "this" : "these"}. Fix or hide what you can, or publish as it is.`
                  : "No sample words, empty photo boxes or dead links."}
          </p>
        </div>

        {issues.length > 0 && (
          <ul className="m-0 mt-4 min-h-0 flex-1 list-none overflow-y-auto border-y border-line p-0">
            {issues.map((issue) => (
              <li key={issue.key} className="border-b border-line px-5 py-3 last:border-b-0 sm:px-6">
                <p className="m-0 text-sm font-bold">{title(issue)}</p>
                {issue.pageTitles.length > 1 && issue.place.area === "section" && <p className="m-0 text-[12px] text-muted">Also on {issue.pageTitles.slice(1).join(", ")}</p>}
                {lines(issue).map((line) => (
                  <p key={line} className="m-0 mt-0.5 break-words text-[13px] leading-[1.5] text-muted">{line}</p>
                ))}
                <div className="mt-2 flex flex-wrap gap-2">
                  {issue.findings.some((f) => f.kind === "shop") || (isShopPart(issue) && issue.findings.every((f) => f.kind === "photo")) ? (
                    <Link href={studioHref("/account/website/products")} className="inline-flex h-9 items-center rounded-[10px] border border-line-strong px-3 text-[13px] font-semibold text-ink no-underline hover:bg-sand">Open products</Link>
                  ) : (
                    <button type="button" onClick={() => onFix(issue)} className="h-9 rounded-[10px] border border-line-strong px-4 text-[13px] font-semibold hover:bg-sand">Fix</button>
                  )}
                  {issue.sectionIds.length > 0 && (
                    <button type="button" disabled={busy} onClick={() => onHide(issue.sectionIds)} className="h-9 rounded-[10px] px-3 text-[13px] font-semibold text-muted hover:bg-sand hover:text-ink disabled:opacity-50">
                      Hide this part
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="flex shrink-0 flex-wrap justify-end gap-2 p-4 sm:px-6">
          <button ref={closeRef} type="button" onClick={onClose} className="h-11 rounded-[12px] border border-line-strong px-4 text-sm font-semibold hover:bg-sand">Keep editing</button>
          {result.kind !== "checking" && (
            <button type="button" disabled={busy} onClick={onPublish} className="h-11 rounded-[12px] bg-ink px-5 text-sm font-bold text-white hover:bg-ink-3 disabled:opacity-50">
              {issues.length || (result.kind === "unread" && result.words) ? "Publish anyway" : "Publish"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
