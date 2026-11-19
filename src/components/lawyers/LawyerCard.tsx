import Link from "next/link";
import { ContactButtons, ScalesIcon, VerifiedLawyer } from "@/components/lawyers/LawyerParts";
import { consultLabel, type LawyerPublic } from "@/lib/lawyers";

/** One lawyer in the directory: facts only, and ways to reach them. */
export function LawyerCard({ lawyer: l }: { lawyer: LawyerPublic }) {
  const place = [l.city, l.state].filter(Boolean).join(", ");
  return (
    <article className="flex flex-col rounded-[20px] border border-line bg-card p-4 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[0_14px_34px_-18px_rgb(11_15_14/0.35)] sm:p-5">
      <Link href={`/shops/${l.slug}`} className="flex items-start gap-3.5">
        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#F4EEE4] text-[#7A5230]">
          {l.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={l.photoUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center">
              <ScalesIcon className="h-7 w-7" />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-extrabold tracking-[-0.01em] hover:underline">{l.name}</span>
          {l.firm && l.firm !== l.name ? <span className="block truncate text-sm text-ink-3">{l.firm}</span> : null}
          <span className="mt-1 flex flex-wrap items-center gap-1.5">
            {l.verified ? <VerifiedLawyer /> : null}
            <span className="text-xs text-muted">
              Called {l.callYear}
              {l.yearsAtBar > 0 ? ` · ${l.yearsAtBar} year${l.yearsAtBar === 1 ? "" : "s"} at the bar` : ""}
            </span>
          </span>
        </span>
      </Link>

      <ul className="mt-3.5 flex flex-wrap gap-1.5">
        {l.practiceAreas.map((a) => (
          <li key={a} className="rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-ink-3">
            {a}
          </li>
        ))}
      </ul>

      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
        {place ? <span>{place}</span> : null}
        {l.consults.map((c) => (
          <span key={c}>{consultLabel[c]}</span>
        ))}
        {l.languages.length ? <span>{l.languages.join(", ")}</span> : null}
      </p>

      <div className="mt-auto pt-4">
        <ContactButtons phone={l.phone} whatsapp={l.whatsapp} email={l.email} name={l.name} compact />
      </div>
    </article>
  );
}
