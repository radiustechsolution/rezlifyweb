"use client";

import { PayWaiting } from "@/components/PayWaiting";
import { usePayPopup } from "@/lib/pay-popup";
import { useEffect, useState } from "react";
import { Stars } from "./Stars";
import { checkSale, fetchOffer, naira, nairaFromKobo, startBuying, type BookOffer, type SaleCheck } from "@/lib/book-sales";
import type { CodeCheck } from "@/lib/book-discounts";
import { CodeBox } from "./CodeBox";

type Phase = { k: "loading" } | { k: "missing" } | { k: "offer"; offer: BookOffer } | { k: "error"; message: string };

const input = "mt-0.5 block h-11 w-full rounded-[10px] border border-line-strong bg-card px-3 text-[15px] text-ink focus:border-ink/40 focus:outline-none";
const primary = "inline-flex h-12 w-full items-center justify-center rounded-[12px] bg-brand-500 px-5 text-[15px] font-bold text-white hover:bg-brand-600 disabled:opacity-50";

/** The page a reader sees to buy a book: the cover, the price, an email and a button. Coming back from Paystack it confirms the payment and offers the download. */
export function BuyBook({ token, paid }: { token: string; paid: string | null }) {
  const [phase, setPhase] = useState<Phase>({ k: "loading" });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [applied, setApplied] = useState<CodeCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sale, setSale] = useState<SaleCheck | null>(null);
  const [checking, setChecking] = useState(Boolean(paid));

  useEffect(() => {
    let live = true;
    fetchOffer(token)
      .then((offer) => live && setPhase({ k: "offer", offer }))
      .catch((e: Error & { status?: number }) => live && setPhase(e.status === 404 ? { k: "missing" } : { k: "error", message: e.message }));
    return () => { live = false; };
  }, [token]);

  async function verify() {
    if (!paid) return;
    setChecking(true);
    setError("");
    try {
      setSale(await checkSale(paid));
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not check your payment.");
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    if (paid) void verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paid]);

  const popup = usePayPopup();
  const forgetPayment = popup.clear;
  useEffect(() => forgetPayment(), [name, email, applied, forgetPayment]);

  async function buy(e: React.FormEvent) {
    e.preventDefault();
    if (phase.k !== "offer") return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError("Type your email, so we can send your receipt and you can get the book again."); return; }
    setBusy(true);
    setError("");
    try {
      const { url, reference } = await startBuying(token, { name: name.trim(), email: email.trim(), code: applied?.code });
      await popup.pay(url, `${window.location.pathname}?paid=${reference}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The payment could not be started.");
    } finally {
      setBusy(false);
    }
  }

  if (phase.k === "loading") return <Shell><p className="m-0 text-center text-sm text-muted">Loading…</p></Shell>;
  if (phase.k === "missing") return <Shell><h1 className="m-0 text-xl font-extrabold">This book is not for sale</h1><p className="mt-2 text-sm text-muted">The link may be old, or the author has stopped selling it.</p></Shell>;
  if (phase.k === "error") return <Shell><p role="alert" className="m-0 text-sm font-semibold">{phase.message}</p></Shell>;

  const { offer } = phase;
  const download = sale?.paid && sale.downloadPath ? sale.downloadPath : null;

  return (
    <Shell>
      <div className="grid gap-6 sm:grid-cols-[200px_1fr]">
        <div>
          {offer.hasCover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/buy/${token}/cover`} alt={`Cover of ${offer.title}`} className="w-full rounded-[4px] border border-line-strong" />
          ) : (
            <div className="flex aspect-[2/3] items-center justify-center rounded-[4px] border border-line-strong bg-sand p-4 text-center text-sm font-bold">{offer.title}</div>
          )}
        </div>
        <div className="min-w-0">
          <h1 className="m-0 text-[26px] font-extrabold leading-tight tracking-[-0.01em]">{offer.title}</h1>
          {offer.subtitle && <p className="mt-1 text-[15px] text-muted">{offer.subtitle}</p>}
          {offer.author && <p className="mt-1 text-[14px] font-semibold">By {offer.author}</p>}

          {offer.rating != null && (offer.ratingCount ?? 0) > 0 && (
            <p className="m-0 mt-3 flex items-center gap-2 text-[13px] text-muted">
              <Stars value={offer.rating} size={16} />
              <span>{offer.rating.toFixed(1)} · {offer.ratingCount} {offer.ratingCount === 1 ? "review" : "reviews"}</span>
            </p>
          )}
          {paid ? (
            <div className="mt-6 space-y-3 rounded-[14px] border border-line p-4">
              {checking ? (
                <p className="m-0 text-sm text-muted">Checking your payment…</p>
              ) : download ? (
                <>
                  <h2 className="m-0 text-[17px] font-extrabold">Thank you. The book is yours.</h2>
                  <p className="m-0 text-sm text-muted">Download it now. Keep this page's address if you want to download it again.</p>
                  <a href={download} className={`${primary} no-underline`}>Download the PDF</a>
                </>
              ) : (
                <>
                  <h2 className="m-0 text-[17px] font-extrabold">We have not received your payment yet</h2>
                  <p className="m-0 text-sm text-muted">If you have just paid, wait a moment and check again. If the payment did not go through, you were not charged.</p>
                  <button type="button" onClick={() => void verify()} className={primary}>Check again</button>
                </>
              )}
              {error && <p role="alert" className="m-0 text-sm font-semibold">{error}</p>}
            </div>
          ) : (
            <form onSubmit={buy} className="mt-6 space-y-3">
              <p className="m-0 text-[22px] font-extrabold">{naira(offer.price)}</p>
              <label className="block text-[12px] text-muted">Your name (optional)
                <input className={input} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </label>
              <label className="block text-[12px] text-muted">Your email
                <input className={input} type="email" value={email} maxLength={190} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              </label>
              {error && <p role="alert" className="m-0 text-sm font-semibold">{error}</p>}
              {offer.hasCodes && <CodeBox token={token} price={offer.price} applied={applied} onApplied={setApplied} />}
              <PayWaiting popup={popup} />
              <button type="submit" hidden={!!popup.waiting} disabled={busy} className={primary}>{busy ? "Opening Paystack…" : `Buy for ${applied ? nairaFromKobo(applied.final) : naira(offer.price)}`}</button>
              <p className="m-0 text-[12px] text-muted">You pay on Paystack, with a card or bank transfer. When it is done you can download the book as a PDF straight away.</p>
            </form>
          )}
        </div>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-sand px-4 py-8 text-ink sm:py-14">
      <div className="mx-auto max-w-3xl rounded-[18px] border border-line bg-card p-5 shadow-card sm:p-8">{children}</div>
    </main>
  );
}
