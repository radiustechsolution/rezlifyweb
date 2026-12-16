"use client";

import type { PublicBook } from "@/lib/public-book";

/** What a reader sees when the author has chosen that nothing is free: the cover, the name, and a Buy button. */
export function BookForSale({ token, book }: { token: string; book: PublicBook }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[460px] flex-col items-center justify-center gap-5 px-5 py-8 text-center text-ink">
      {book.hasCover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/read/${token}/cover?v=${encodeURIComponent(book.updatedAt)}`} alt={`Cover of ${book.title}`} width={200} height={300} className="h-auto w-[200px] rounded-[3px] border border-line shadow-md" />
      ) : (
        <div className="flex h-[300px] w-[200px] flex-col justify-end rounded-[3px] bg-ink p-4 text-left text-card shadow-md">
          <div className="font-serif text-xl leading-tight">{book.title}</div>
          {book.author && <div className="mt-2 text-xs opacity-80">{book.author}</div>}
        </div>
      )}
      <div>
        <h1 className="m-0 font-serif text-2xl leading-tight">{book.title}</h1>
        {book.subtitle && <p className="m-0 mt-1 text-sm text-muted">{book.subtitle}</p>}
        {book.author && <p className="m-0 mt-1 text-sm text-muted">{book.author}</p>}
        <p className="m-0 mt-3 text-sm text-muted">This book is for sale. Buy it to read it on any phone.</p>
      </div>
      <a href={`/buy/${token}`} className="inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-ink px-5 text-[15px] font-semibold text-card hover:opacity-90">Buy the book</a>
    </main>
  );
}
