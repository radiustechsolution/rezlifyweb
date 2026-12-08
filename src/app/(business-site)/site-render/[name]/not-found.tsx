import Link from "next/link";

export default function SiteNotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 text-center">
      <div>
        <p className="text-lg font-extrabold">We couldn&apos;t find this page</p>
        <p className="mt-1 text-sm text-muted">The website may not be published yet, or the link is wrong.</p>
        <Link href="/" className="mt-4 inline-flex h-10 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
