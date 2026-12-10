"use client";

import { useEffect, useState } from "react";
import { fetchDelivery, saveDelivery, type DeliverySettings as Rules } from "@/lib/site-orders";
import { cn } from "@/lib/utils";

const field = "h-11 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[15px] text-ink";
const small = "inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";
const toNaira = (kobo: number | null) => (kobo === null ? "" : String(Math.round(kobo) / 100));

type Form = { enabled: boolean; flat: string; areas: { name: string; fee: string }[]; feePay: "online" | "rider"; eta: string };

const toForm = (r: Rules): Form => ({ enabled: r.enabled, flat: toNaira(r.flatFee), areas: r.areas.map((a) => ({ name: a.name, fee: toNaira(a.fee) })), feePay: r.feePay, eta: r.eta });

/** Parses naira the owner typed into kobo; null when it is not a sensible amount. */
function kobo(text: string): number | null {
  const n = Number(text.replace(/,/g, "").trim());
  return text.trim() !== "" && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
}

/** The owner's delivery rules: whether they deliver, what it costs, who is paid the fee, and how long it takes. */
export function DeliverySettings() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form | null>(null);
  const [problem, setProblem] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchDelivery().then((r) => alive && setForm(toForm(r))).catch(() => alive && setProblem("We couldn't load your delivery settings."));
    return () => {
      alive = false;
    };
  }, []);

  if (!form) return problem ? <p role="alert" className="mt-4 text-sm text-red-600">{problem}</p> : null;

  const set = (patch: Partial<Form>) => {
    setForm({ ...form, ...patch });
    setSaved("");
  };
  const summary = !form.enabled ? "Pickup only" : form.areas.length > 0 ? `${form.areas.length} area${form.areas.length === 1 ? "" : "s"}` : form.flat.trim() === "" ? "No fee set" : kobo(form.flat) === 0 ? "Free delivery" : `₦${Number(form.flat).toLocaleString("en-NG")} everywhere`;

  async function save() {
    if (!form) return;
    setProblem("");
    const flat = form.flat.trim() === "" ? null : kobo(form.flat);
    if (form.flat.trim() !== "" && flat === null) return setProblem("Give the delivery fee in naira, like 1500.");
    const areas: { name: string; fee: number }[] = [];
    for (const a of form.areas) {
      if (!a.name.trim() && a.fee.trim() === "") continue;
      const fee = kobo(a.fee);
      if (!a.name.trim() || fee === null) return setProblem("Each area needs a name and a fee in naira. Use 0 for free.");
      areas.push({ name: a.name.trim(), fee });
    }
    if (form.enabled && areas.length === 0 && flat === null) return setProblem("Set a delivery fee, or add the areas you deliver to. Use 0 for free delivery.");

    setBusy(true);
    try {
      const r = await saveDelivery({ enabled: form.enabled, flatFee: flat, areas, feePay: form.feePay, eta: form.eta.trim() });
      setForm(toForm(r));
      setSaved("Saved. New orders use these rules.");
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "We couldn't save that. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-5 rounded-[16px] border border-line bg-card p-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent p-0 text-left">
        <span><span className="block text-[16px] font-extrabold">Delivery</span><span className="text-[13px] text-muted">{summary}</span></span>
        <span className="text-sm font-semibold underline">{open ? "Close" : "Change"}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-4">
          <label className="flex items-center gap-2.5 text-[15px] font-semibold">
            <input type="checkbox" className="size-5" checked={form.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
            I deliver orders
          </label>
          {!form.enabled && <p className="text-[13px] text-muted">Customers can only pick up. The delivery choice is hidden at checkout.</p>}

          {form.enabled && (
            <>
              <label className="block">
                <span className="mb-1 block text-[13px] font-semibold">{form.areas.length > 0 ? "Fee for everywhere else (₦)" : "Delivery fee (₦)"}</span>
                <input className={field} inputMode="decimal" placeholder="1500" value={form.flat} onChange={(e) => set({ flat: e.target.value })} />
                <span className="mt-1 block text-[12px] text-muted">{form.areas.length > 0 ? "For places not in your list below. Leave empty to deliver only to the areas you list." : "Charged on every delivery. Enter 0 for free delivery."}</span>
              </label>

              <div>
                <p className="mb-1 text-[13px] font-semibold">Fees by area (optional)</p>
                <ul className="space-y-2">
                  {form.areas.map((a, i) => (
                    <li key={i} className="flex gap-2">
                      <input className={cn(field, "flex-1")} aria-label="Area name" placeholder="Akure town" value={a.name} maxLength={60} onChange={(e) => set({ areas: form.areas.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                      <input className={cn(field, "w-28")} aria-label="Fee in naira" inputMode="decimal" placeholder="1000" value={a.fee} onChange={(e) => set({ areas: form.areas.map((x, j) => (j === i ? { ...x, fee: e.target.value } : x)) })} />
                      <button type="button" className={small} aria-label="Remove this area" onClick={() => set({ areas: form.areas.filter((_, j) => j !== i) })}>Remove</button>
                    </li>
                  ))}
                </ul>
                {form.areas.length < 20 && <button type="button" className={cn(small, "mt-2")} onClick={() => set({ areas: [...form.areas, { name: "", fee: "" }] })}>Add an area</button>}
              </div>

              <fieldset className="m-0 border-0 p-0">
                <legend className="mb-1.5 text-[13px] font-semibold">Who is the delivery fee paid to?</legend>
                {([
                  ["online", "The customer pays it online with their order. It comes to you with the order's payout, and you pay your rider."],
                  ["rider", "The customer pays the rider in cash when it arrives. It is not part of the online payment."],
                ] as const).map(([key, text]) => (
                  <label key={key} className="mb-2 flex items-start gap-2.5 text-[14px]">
                    <input type="radio" name="fee-pay" className="mt-1 size-4" checked={form.feePay === key} onChange={() => set({ feePay: key })} />
                    {text}
                  </label>
                ))}
              </fieldset>

              <label className="block">
                <span className="mb-1 block text-[13px] font-semibold">How long does delivery take? (optional)</span>
                <input className={field} placeholder="Within 2 hours" maxLength={80} value={form.eta} onChange={(e) => set({ eta: e.target.value })} />
              </label>
            </>
          )}

          {problem && <p role="alert" className="text-sm text-red-600">{problem}</p>}
          {saved && <p role="status" className="text-sm font-semibold">{saved}</p>}
          <button type="button" disabled={busy} onClick={() => void save()} className={cn(small, "border-ink bg-ink text-white hover:bg-ink-3")}>{busy ? "Saving…" : "Save delivery settings"}</button>
        </div>
      )}
    </section>
  );
}
