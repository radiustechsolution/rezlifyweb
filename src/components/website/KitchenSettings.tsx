"use client";

import { useEffect, useState } from "react";
import { fetchKitchen, pauseKitchen, saveKitchen, KITCHEN_DAYS, type KitchenDay, type KitchenDayKey, type KitchenSettings as Kitchen } from "@/lib/site-orders";
import { cn } from "@/lib/utils";

const field = "h-11 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[15px] text-ink";
const small = "inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3 text-[13px] font-semibold text-ink hover:border-ink/40 disabled:opacity-40";
const NAMES: Record<KitchenDayKey, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };

type Form = { hoursOn: boolean; days: Record<KitchenDayKey, KitchenDay>; pausedMessage: string; minimum: string };
const toForm = (k: Kitchen): Form => ({ hoursOn: k.hoursOn, days: k.days, pausedMessage: k.pausedMessage, minimum: k.minimum ? String(Math.round(k.minimum) / 100) : "" });

/** Whether the shop is taking orders now, a one-tap pause, opening hours, and the least an order can be. */
export function KitchenSettings() {
  const [kitchen, setKitchen] = useState<Kitchen | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchKitchen()
      .then((k) => {
        if (!alive) return;
        setKitchen(k);
        setForm(toForm(k));
      })
      .catch(() => alive && setProblem("We couldn't load your opening hours."));
    return () => {
      alive = false;
    };
  }, []);

  if (!kitchen || !form) return problem ? <p role="alert" className="mt-4 text-sm text-red-600">{problem}</p> : null;

  const set = (patch: Partial<Form>) => {
    setForm({ ...form, ...patch });
    setSaved("");
  };
  const setDay = (key: KitchenDayKey, patch: Partial<KitchenDay>) => set({ days: { ...form.days, [key]: { ...form.days[key], ...patch } } });
  const status = kitchen.status;

  async function togglePause() {
    if (!kitchen || !form) return;
    setBusy(true);
    setProblem("");
    try {
      const k = await pauseKitchen(!kitchen.paused, !kitchen.paused ? form.pausedMessage.trim() : undefined);
      setKitchen(k);
      setForm({ ...form, pausedMessage: k.pausedMessage });
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "We couldn't change that. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!kitchen || !form) return;
    setProblem("");
    const text = form.minimum.trim().replace(/,/g, "");
    const minimumNaira = text === "" ? null : Number(text);
    if (minimumNaira !== null && (!Number.isInteger(minimumNaira) || minimumNaira < 0)) return setProblem("Give the minimum order in whole naira, like 3000.");
    if (form.hoursOn && !KITCHEN_DAYS.some((d) => form.days[d].open)) return setProblem("Open at least one day, or turn opening hours off.");

    setBusy(true);
    try {
      const k = await saveKitchen({ hoursOn: form.hoursOn, days: form.days, paused: kitchen.paused, pausedMessage: form.pausedMessage.trim(), minimumNaira });
      setKitchen(k);
      setForm(toForm(k));
      setSaved("Saved. Customers see this straight away.");
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "We couldn't save that. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const summary = [kitchen.hoursOn ? "Opening hours on" : "Open all day", kitchen.minimum ? `minimum ₦${(kitchen.minimum / 100).toLocaleString("en-NG")}` : null].filter(Boolean).join(" · ");

  return (
    <section className="mt-5 rounded-[16px] border border-line bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="flex items-center gap-2 text-[16px] font-extrabold">
            <span aria-hidden className={cn("inline-block size-2.5 rounded-full", status.open ? "bg-emerald-600" : "bg-red-600")} />
            {status.open ? "Taking orders" : status.reason === "paused" ? "Orders paused" : "Closed now"}
          </span>
          <span className="block text-[13px] text-muted">{status.open ? "Customers can order now." : status.message}</span>
        </div>
        <button type="button" disabled={busy} onClick={() => void togglePause()} className={cn(small, !kitchen.paused && "border-ink")}>
          {kitchen.paused ? "Start taking orders" : "Pause orders"}
        </button>
      </div>
      {!kitchen.paused && (
        <label className="mt-3 block">
          <span className="mb-1 block text-[12px] text-muted">Message customers see while paused (optional)</span>
          <input className={field} maxLength={160} placeholder="Back at 6pm. Thank you for your patience." value={form.pausedMessage} onChange={(e) => set({ pausedMessage: e.target.value })} />
        </label>
      )}

      <div className="mt-4 border-t border-line pt-3">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent p-0 text-left">
          <span><span className="block text-[15px] font-extrabold">Opening hours and minimum order</span><span className="text-[13px] text-muted">{summary}</span></span>
          <span className="text-sm font-semibold underline">{open ? "Close" : "Change"}</span>
        </button>

        {open && (
          <div className="mt-4 space-y-4">
            <label className="flex items-center gap-2.5 text-[15px] font-semibold">
              <input type="checkbox" className="size-5" checked={form.hoursOn} onChange={(e) => set({ hoursOn: e.target.checked })} />
              Only take orders during opening hours
            </label>
            {form.hoursOn && (
              <>
                <ul className="m-0 list-none space-y-2 p-0">
                  {KITCHEN_DAYS.map((d) => (
                    <li key={d} className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                      <label className="flex w-36 items-center gap-2 text-[14px] font-semibold">
                        <input type="checkbox" className="size-4" checked={form.days[d].open} onChange={(e) => setDay(d, { open: e.target.checked })} />
                        {NAMES[d]}
                      </label>
                      {form.days[d].open ? (
                        <div className="flex basis-full items-center gap-2 pl-6 sm:basis-auto sm:pl-0">
                          <input type="time" aria-label={`${NAMES[d]} opens`} className={cn(field, "w-36")} value={form.days[d].from} onChange={(e) => setDay(d, { from: e.target.value })} />
                          <span className="text-[13px] text-muted">to</span>
                          <input type="time" aria-label={`${NAMES[d]} closes`} className={cn(field, "w-36")} value={form.days[d].to} onChange={(e) => setDay(d, { to: e.target.value })} />
                        </div>
                      ) : (
                        <span className="text-[13px] text-muted">Closed</span>
                      )}
                    </li>
                  ))}
                </ul>
                <p className="text-[12px] text-muted">Times are Nigerian time. A closing time earlier than the opening time means you stay open past midnight.</p>
              </>
            )}
            <label className="block">
              <span className="mb-1 block text-[13px] font-semibold">Minimum order (₦, optional)</span>
              <input className={field} inputMode="numeric" placeholder="3000" value={form.minimum} onChange={(e) => set({ minimum: e.target.value })} />
              <span className="mt-1 block text-[12px] text-muted">The food total before delivery. Customers below it are told how much more to add.</span>
            </label>

            {problem && <p role="alert" className="text-sm text-red-600">{problem}</p>}
            {saved && <p role="status" className="text-sm font-semibold">{saved}</p>}
            <button type="button" disabled={busy} onClick={() => void save()} className={cn(small, "border-ink bg-ink text-white hover:bg-ink-3")}>{busy ? "Saving…" : "Save hours and minimum"}</button>
          </div>
        )}
      </div>
      {!open && problem && <p role="alert" className="mt-3 text-sm text-red-600">{problem}</p>}
    </section>
  );
}
