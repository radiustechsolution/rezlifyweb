"use client";

import { useCallback, useEffect, useState } from "react";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { timeAgo } from "@/lib/format";
import { slugify, states } from "@/lib/mock/locations";
import { cn } from "@/lib/utils";

type Tab = "pending" | "added";

type Town = {
  id: number;
  name: string;
  slug: string;
  status: "pending" | "approved";
  state: { name: string; slug: string };
  addedBy: { id: string; name: string; email: string } | null;
  addedAt: string | null;
  uses: { ads: number; people: number; businesses: number };
  similar: { name: string; slug: string }[];
};

const tabs: { id: Tab; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "added", label: "Approved, added by people" },
];

async function act(id: number, action: "approve" | "merge" | "remove", body: object = {}) {
  const res = await fetch(`/api/admin/towns/${id}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
  if (!res.ok) throw new Error(data.errors ? Object.values(data.errors)[0]?.[0] : data.message ?? "Something went wrong.");
  return data.message ?? "Done.";
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Staff: towns people added with "My town isn't listed". Approve them (fixing the spelling),
 * merge them into a town we already have (so rankings don't split), or remove unused ones.
 */
export function AdminTowns() {
  const [status, setStatus] = useState<Tab>("pending");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [rows, setRows] = useState<Town[] | null>(null);
  const [counts, setCounts] = useState<Record<Tab, number>>({ pending: 0, added: 0 });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setRows(null);
    setError("");
    try {
      const params = new URLSearchParams({ status });
      if (term) params.set("q", term);
      const res = await fetch(`/api/admin/towns?${params}`, { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!res.ok) throw new Error();
      const body = (await res.json()) as { data: Town[]; meta: { counts: Record<Tab, number> } };
      setRows(body.data);
      setCounts(body.meta.counts);
    } catch {
      setError("We couldn't load towns. Please try again.");
      setRows([]);
    }
  }, [status, term]);

  useEffect(() => {
    void load();
  }, [load]);

  function done(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4000);
    void load();
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end gap-1 border-b border-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setStatus(t.id)}
            className={cn("relative -mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold", status === t.id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink")}
          >
            {t.label}
            <span className={cn("rounded-full px-1.5 text-xs", t.id === "pending" && counts.pending ? "bg-amber-500 text-ink" : "text-subtle")}>
              {counts[t.id] ?? 0}
            </span>
          </button>
        ))}
      </div>

      <form
        className="mt-4 flex max-w-xl gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTerm(q.trim());
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search town name"
          className="h-11 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-sm focus:border-ink/40 focus:outline-none"
        />
        <button type="submit" className="h-11 rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          Search
        </button>
      </form>

      {notice ? <p className="mt-4 rounded-xl bg-primary-soft px-4 py-2.5 text-sm font-medium text-brand-700">{notice}</p> : null}
      {error ? <p className="mt-4 text-sm text-danger-600">{error}</p> : null}

      <div className="mt-5 space-y-4">
        {rows === null ? (
          <p className="text-sm text-muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="rounded-[20px] border border-dashed border-line-strong bg-card px-6 py-12 text-center text-sm text-muted">
            {status === "pending" ? "No towns waiting. New ones show here when people add them." : "No towns here yet."}
          </p>
        ) : (
          rows.map((town) => <TownCard key={town.id} town={town} onDone={done} />)
        )}
      </div>
    </div>
  );
}

function TownCard({ town, onDone }: { town: Town; onDone: (message: string) => void }) {
  const [name, setName] = useState(town.name);
  const [into, setInto] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const used = town.uses.ads + town.uses.people + town.uses.businesses;
  const others = (states.find((s) => s.slug === town.state.slug)?.cities ?? [])
    .filter((c) => slugify(c) !== town.slug)
    .map((c) => ({ id: slugify(c), label: c }));
  const intoName = others.find((o) => o.id === into)?.label ?? "";

  async function run(action: "approve" | "merge" | "remove", body: object = {}, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError("");
    try {
      onDone(await act(town.id, action, body));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  const moveText = (target: string) =>
    `Merge ${town.name} into ${target}? ${used ? `Its ${plural(town.uses.ads, "ad", "ads")}, ${plural(town.uses.people, "profile", "profiles")} and ${plural(town.uses.businesses, "business", "businesses")} move to ${target}, and ` : ""}${town.name} is removed.`;

  return (
    <article className="rounded-[20px] border border-line bg-card p-4 shadow-[var(--shadow-card)] sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">
            {town.name}
            <span className="font-semibold text-muted">, {town.state.name}</span>
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {town.addedBy ? (
              <>
                Added by {town.addedBy.name} <span className="text-subtle">({town.addedBy.email})</span>
              </>
            ) : (
              "Added by someone who has since left"
            )}
            {town.addedAt ? ` · ${timeAgo(town.addedAt)}` : ""}
          </p>
        </div>
        <p className="rounded-full bg-sand px-3 py-1 text-xs font-semibold text-ink-3">
          {used
            ? `Used by ${[
                town.uses.ads && plural(town.uses.ads, "ad", "ads"),
                town.uses.people && plural(town.uses.people, "profile", "profiles"),
                town.uses.businesses && plural(town.uses.businesses, "business", "businesses"),
              ]
                .filter(Boolean)
                .join(", ")}`
            : "Not used yet"}
        </p>
      </div>

      {town.similar.length ? (
        <div className="mt-4 rounded-2xl bg-sand px-4 py-3">
          <p className="text-sm font-semibold">Looks like a town we already have</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {town.similar.map((s) => (
              <button
                key={s.slug}
                type="button"
                disabled={busy}
                onClick={() => void run("merge", { into: s.slug }, moveText(s.name))}
                className="inline-flex h-9 items-center rounded-[10px] border border-line-strong bg-card px-3 text-sm font-semibold hover:border-ink/40 disabled:opacity-60"
              >
                Merge into {s.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {town.status === "pending" ? (
          <div className="rounded-2xl border border-line p-4">
            <p className="text-sm font-semibold">It&apos;s a real town</p>
            <p className="mt-0.5 text-xs text-muted">Fix the spelling if needed, then approve. Everyone will see it in the list.</p>
            <div className="mt-3 flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={50}
                aria-label="Town name"
                className="h-10 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-card px-3 text-sm focus:border-ink/40 focus:outline-none"
              />
              <button
                type="button"
                disabled={busy || name.trim().length < 2}
                onClick={() => void run("approve", name.trim() !== town.name ? { name: name.trim() } : {})}
                className="inline-flex h-10 shrink-0 items-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white disabled:opacity-60"
              >
                Approve
              </button>
            </div>
          </div>
        ) : null}

        <div className="rounded-2xl border border-line p-4">
          <p className="text-sm font-semibold">It&apos;s another name for a town we have</p>
          <p className="mt-0.5 text-xs text-muted">Everything using it moves to the town you pick, so rankings stay in one place.</p>
          <div className="mt-3 flex items-end gap-2">
            <FilterSelect
              label="Merge into"
              hideLabel
              name="into"
              placeholder={`Choose a town in ${town.state.name}`}
              value={into}
              onChange={setInto}
              options={others}
              className="min-w-0 flex-1"
            />
            <button
              type="button"
              disabled={busy || !into}
              onClick={() => void run("merge", { into }, moveText(intoName))}
              className="inline-flex h-10 shrink-0 items-center rounded-[10px] border border-line-strong px-4 text-sm font-semibold hover:border-ink/40 disabled:opacity-60"
            >
              Merge
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {error ? <p className="text-sm text-danger-600">{error}</p> : <span />}
        <button
          type="button"
          disabled={busy || used > 0}
          title={used > 0 ? "In use: merge it into the right town instead." : undefined}
          onClick={() => void run("remove", {}, `Remove ${town.name}? Use this for names that aren't real places.`)}
          className="text-sm font-semibold text-danger-600 underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-subtle disabled:no-underline"
        >
          {used > 0 ? "In use, can't remove" : "Remove, not a real place"}
        </button>
      </div>
    </article>
  );
}
