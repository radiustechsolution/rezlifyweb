/**
 * Moving questions around. A follow-up travels with the question it depends on, and can never sit above it
 * (nobody could have answered that question yet).
 */
type Item = { id: string; showIf?: { id: string; is: string } | null };

/** The question and every follow-up that hangs from it. */
function family<T extends Item>(list: T[], id: string) {
  const ids = new Set([id]);
  for (const q of list) if (q.showIf && ids.has(q.showIf.id)) ids.add(q.id);
  return ids;
}

/** The list with the question at `from` moved to where `to` is, or null when that isn't a move. */
export function moveQuestion<T extends Item>(list: T[], from: number, to: number): T[] | null {
  const moving = list[from];
  let anchor = list[to];
  if (!moving || !anchor) return null;
  const block = family(list, moving.id);
  if (block.has(anchor.id)) return null;

  // Don't land in the middle of someone else's follow-ups: step over the whole group.
  for (;;) {
    const parent = list.find((q) => q.id === anchor.showIf?.id);
    if (!parent || block.has(parent.id) || family(list, parent.id).has(moving.id)) break;
    anchor = parent;
  }

  const rest = list.filter((q) => !block.has(q.id));
  let at = rest.indexOf(anchor);
  if (to > from) {
    const group = family(list, anchor.id);
    at = rest.reduce((last, q, i) => (group.has(q.id) ? i : last), at) + 1;
  }
  const next = [...rest.slice(0, at), ...list.filter((q) => block.has(q.id)), ...rest.slice(at)];

  const seen = new Set<string>();
  for (const q of next) {
    if (q.showIf && !seen.has(q.showIf.id) && list.some((p) => p.id === q.showIf?.id)) return null;
    seen.add(q.id);
  }
  return next.every((q, i) => q === list[i]) ? null : next;
}

/** Where the down arrow goes: the first question below that doesn't travel with this one. */
export function below<T extends Item>(list: T[], from: number) {
  const block = family(list, list[from].id);
  return list.findIndex((q, i) => i > from && !block.has(q.id));
}
