export const card = "rounded-[16px] border border-line bg-card p-4 sm:p-5";
export const input = "h-11 w-full min-w-0 rounded-[10px] border border-line-strong bg-card px-3 text-[15px] text-ink";
export const area = "w-full rounded-[10px] border border-line-strong bg-card px-3 py-2.5 text-[15px] text-ink";
export const btn = "inline-flex h-10 items-center justify-center rounded-[10px] border border-line-strong bg-card px-4 text-sm font-semibold text-ink hover:border-ink/40 disabled:opacity-50";
export const primary = "inline-flex h-10 items-center justify-center rounded-[10px] bg-brand-500 px-4 text-sm font-bold text-white hover:bg-brand-600 disabled:opacity-50";
export const label = "grid gap-1.5 text-[13px] font-bold";
export const problem = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");
