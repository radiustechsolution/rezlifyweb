"use client";

import { useEffect, useMemo, useState } from "react";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { states } from "@/lib/mock/locations";

type Props = {
  /** The chosen state's slug, e.g. "ondo". */
  state: string;
  /** The chosen town's name, e.g. "Akure". */
  value: string;
  onChange: (town: string) => void;
  name?: string;
  label?: string;
};

/** Towns staff approved after this version of the website was built, per state (fetched once). */
const live = new Map<string, Promise<string[]>>();

function liveTowns(state: string): Promise<string[]> {
  if (!live.has(state)) {
    live.set(
      state,
      fetch(`/api/towns?state=${encodeURIComponent(state)}`, { headers: { Accept: "application/json" } })
        .then((r) => (r.ok ? r.json() : { towns: [] }))
        .then((b: { towns?: string[] }) => b.towns ?? [])
        .catch(() => []),
    );
  }
  return live.get(state)!;
}

const input =
  "h-11 w-full rounded-[10px] border border-line-strong bg-card px-3 text-sm placeholder:text-subtle focus:border-ink/40 focus:outline-none";

/**
 * City / area picker for a state, with "My town isn't listed": people type their town and can
 * use it straight away; our team checks it before it shows for everyone.
 */
export function TownPicker({ state, value, onChange, name = "city", label = "City / area" }: Props) {
  const [fetched, setFetched] = useState<{ state: string; towns: string[] }>({ state: "", towns: [] });
  const [added, setAdded] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!state) return;
    let current = true;
    void liveTowns(state).then((towns) => current && setFetched({ state, towns }));
    return () => {
      current = false;
    };
  }, [state]);

  // Reset the "add a town" box when the state changes (adjusting state during render, not in an effect).
  const [shownFor, setShownFor] = useState(state);
  if (shownFor !== state) {
    setShownFor(state);
    setAdding(false);
    setTyped("");
    setError("");
    setNote("");
  }

  const options = useMemo(() => {
    const built = states.find((s) => s.slug === state)?.cities ?? [];
    const extra = fetched.state === state ? fetched.towns : [];
    const all = new Map<string, string>();
    for (const town of [...built, ...extra, ...added, ...(value ? [value] : [])]) {
      const key = town.toLowerCase();
      if (!all.has(key)) all.set(key, town);
    }
    return [...all.values()].sort((a, b) => a.localeCompare(b)).map((t) => ({ id: t, label: t }));
  }, [state, fetched, added, value]);

  async function add() {
    const town = typed.trim();
    if (town.length < 2) {
      setError("Type the name of your town.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/towns", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ state, name: town }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        data?: { name: string };
        message?: string;
        errors?: Record<string, string[]>;
      };
      if (res.status === 401) throw new Error("Please sign in to add your town.");
      if (!res.ok || !body.data) throw new Error(body.errors ? Object.values(body.errors)[0]?.[0] : body.message ?? "We couldn't add your town. Please try again.");

      const saved = body.data.name;
      setAdded((list) => (list.includes(saved) ? list : [...list, saved]));
      onChange(saved);
      setNote(body.message ?? "");
      setAdding(false);
      setTyped("");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "We couldn't add your town. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <FilterSelect
        label={label}
        name={name}
        placeholder={state ? "Choose city or area" : "Choose a state first"}
        value={value}
        onChange={(v) => {
          setNote("");
          onChange(v);
        }}
        options={options}
        isDisabled={!state}
      />

      {state && !adding ? (
        <button
          type="button"
          onClick={() => {
            setAdding(true);
            setNote("");
          }}
          className="mt-1.5 text-xs font-semibold text-muted underline underline-offset-4 hover:text-ink"
        >
          My town isn&apos;t listed
        </button>
      ) : null}

      {state && adding ? (
        <div className="mt-2 rounded-xl border border-line bg-sand/60 p-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-ink">Name of your town or area</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void add();
                }
              }}
              maxLength={50}
              autoFocus
              placeholder="e.g. Akungba-Akoko"
              className={input}
            />
          </label>
          {error ? <p className="mt-1.5 text-xs font-medium text-danger-600">{error}</p> : null}
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void add()}
              className="inline-flex h-9 items-center rounded-[10px] bg-ink px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Adding…" : "Add town"}
            </button>
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setError("");
              }}
              className="inline-flex h-9 items-center rounded-[10px] px-3 text-sm font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
          <p className="mt-2 text-xs text-muted">Check the spelling. You can use it straight away; our team checks new towns before they show for everyone.</p>
        </div>
      ) : null}

      {note ? <p className="mt-1.5 text-xs text-muted">{note}</p> : null}
    </div>
  );
}
