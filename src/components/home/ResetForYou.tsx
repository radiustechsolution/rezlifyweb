"use client";

import { useRouter } from "next/navigation";
import { clearInterests } from "@/lib/interests";

/** Lets people wipe what we've learned and see the plain newest ads again. */
export function ResetForYou() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        clearInterests();
        router.refresh();
      }}
      className="shrink-0 text-sm font-semibold text-muted underline-offset-4 hover:text-ink hover:underline"
    >
      Reset
    </button>
  );
}
