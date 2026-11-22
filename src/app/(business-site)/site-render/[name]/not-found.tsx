import { site } from "@/lib/site";

/** name.rezlify.com with no webpage behind it (yet). */
export default function NoSite() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-paper px-6 text-center">
      <div className="max-w-sm">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">{site.name}</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.02em]">There&apos;s no webpage here yet</h1>
        <p className="mt-2 text-sm text-muted">This address isn&apos;t in use, or the page is offline right now.</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <a href={site.url} className="inline-flex h-11 items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-white">
            Go to {site.name}
          </a>
          <a href={`${site.url}/account/website`} className="inline-flex h-11 items-center justify-center rounded-full border border-line-strong bg-card px-5 text-sm font-semibold">
            Get your business webpage
          </a>
        </div>
      </div>
    </main>
  );
}
