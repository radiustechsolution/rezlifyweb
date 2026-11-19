import { ContactButtons, ScalesIcon, VerifiedLawyer } from "@/components/lawyers/LawyerParts";
import { consultLabel, type LawyerPublic } from "@/lib/lawyers";

/** On a listed lawyer's business page: the checked facts and how to reach them. */
export function LawyerBlock({ lawyer: l }: { lawyer: LawyerPublic }) {
  const facts = [
    { label: "Called to the bar", value: `${l.callYear}${l.yearsAtBar > 0 ? ` (${l.yearsAtBar} year${l.yearsAtBar === 1 ? "" : "s"})` : ""}` },
    { label: "NBA branch", value: l.nbaBranch },
    l.firm ? { label: "Firm or chambers", value: l.firm } : null,
    l.languages.length ? { label: "Languages", value: l.languages.join(", ") } : null,
    { label: "Meets clients", value: l.consults.map((c) => consultLabel[c].replace(/^Meets |^Consults /, "")).join(" and ") },
  ].filter((f): f is { label: string; value: string } => f !== null);

  return (
    <section id="lawyer" aria-labelledby="lawyer-title" className="scroll-mt-24 overflow-hidden rounded-[20px] border border-line bg-card shadow-[var(--shadow-card)]">
      <div className="flex items-start gap-3 bg-[#2B2118] px-5 py-4 text-white sm:px-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E9D8BE]">
          <ScalesIcon className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h2 id="lawyer-title" className="text-lg font-extrabold">
            Legal practice
          </h2>
          <VerifiedLawyer light className="mt-1" />
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.1em] text-subtle">Areas of practice</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {l.practiceAreas.map((a) => (
            <li key={a} className="rounded-full bg-[#F4EEE4] px-3 py-1.5 text-sm font-semibold text-[#5C3E24]">
              {a}
            </li>
          ))}
        </ul>

        <dl className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-xs text-muted">{f.label}</dt>
              <dd className="font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6">
          <ContactButtons phone={l.phone} whatsapp={l.whatsapp} email={l.email} name={l.name} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          You deal with this lawyer directly. Rezlify doesn&apos;t charge you, give legal advice or share in their fees.
        </p>
      </div>
    </section>
  );
}
