"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Type the code printed under the QR, e.g. RZK-7KQ2M9-H4QX8MZT. */
export function VerifyForm({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState(initial);
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const clean = code.toUpperCase().replace(/[^0-9A-Z]/g, "");
    // A prefix (RZK for bookings, RZ for orders), 6 characters, then 8: put the dashes back
    // so a code typed without them still works.
    const m = clean.match(/^([A-Z]{2,4}?)([0-9A-Z]{6})([0-9A-Z]{8})$/);
    if (!m) {
      setError("Enter the full code under the QR, e.g. RZK-7KQ2M9-H4QX8MZT.");
      return;
    }
    setError("");
    router.push(`/receipts/${m[1]}-${m[2]}-${m[3]}`);
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="receipt-code" className={cn("block font-semibold", compact ? "text-sm" : "text-[15px]")}>
        Receipt code
      </label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          id="receipt-code"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            if (error) setError("");
          }}
          placeholder="RZK-7KQ2M9-H4QX8MZT"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          maxLength={30}
          className="h-12 w-full min-w-0 rounded-[10px] sm:flex-1 border border-line-strong bg-card px-4 font-mono text-[15px] uppercase tracking-wide placeholder:normal-case placeholder:text-subtle focus:border-ink/40 focus:outline-none"
        />
        <button type="submit" className="h-12 shrink-0 rounded-[10px] bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-ink-3">
          Check receipt
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium text-danger-600">
          {error}
        </p>
      ) : null}
    </form>
  );
}
