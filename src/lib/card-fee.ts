/**
 * What to add to an order so that, after Paystack takes its card charge, the business is left with the full amount.
 * Same sums as the API (App\Support\CardFee): 1.5% plus 100 naira (the 100 is waived under 2,500 naira), at most 2,000 naira.
 * Amounts are kobo.
 */
export function cardFeeOn(net: number): number {
  if (!(net > 0)) return 0;
  const gross = Math.floor((net * 1000 + 984) / 985);
  if (gross < 250_000) return gross - net;
  const withFlat = Math.floor(((net + 10_000) * 1000 + 984) / 985);
  return Math.min(withFlat - net, 200_000);
}
