"use client";

import { useEffect } from "react";
import { ROLE_NAMES, fetchTeam, switchTo, syncActing, useActingAs } from "@/lib/team";

/** Says plainly whose account is being worked on, with the way back to your own. */
export function TeamBanner({ floating = false }: { /** Over a full-screen workspace, so it takes no height from it. */ floating?: boolean }) {
  const team = useActingAs();
  const ownerId = team?.ownerId;

  // The owner may have changed the role, or removed them, since it was picked.
  useEffect(() => {
    if (!ownerId) return;
    fetchTeam().then(syncActing).catch(() => undefined);
  }, [ownerId]);

  if (!team) return null;
  return (
    <div role="status" className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-[#14201b] px-4 py-2 text-center text-[13px] font-bold text-white ${floating ? "fixed bottom-20 left-1/2 z-[60] w-max max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-full lg:bottom-3" : ""}`}>
      <span className={floating ? "max-sm:hidden" : ""}>You are working on {team.ownerName}&apos;s account as {ROLE_NAMES[team.role]}.</span>
      {floating && <span className="max-w-[190px] truncate sm:hidden">{team.ownerName} · {ROLE_NAMES[team.role]}</span>}
      <button type="button" onClick={() => switchTo(null)} className="shrink-0 rounded-full border border-white/50 px-3 py-0.5 font-extrabold">{floating ? "Exit" : "Back to my own"}</button>
    </div>
  );
}
