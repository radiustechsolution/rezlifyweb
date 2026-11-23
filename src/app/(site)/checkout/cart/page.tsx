import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CartCheckout } from "@/components/orders/CartCheckout";
import { TOKEN_COOKIE } from "@/lib/server/laravel";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ items?: string; from?: string; single?: string }> };

/**
 * Checkout for a store's cart (from its webpage, name.rezlify.com): /checkout/cart?items=id:2,id:1&from=name
 * One payment for everything, held by Rezlify until the order arrives.
 */
export default async function CartCheckoutPage({ searchParams }: Props) {
  const { items = "", from = "", single } = await searchParams;
  const store = /^[a-z0-9-]{1,40}$/.test(from) ? from : null;

  const signedIn = Boolean((await cookies()).get(TOKEN_COOKIE)?.value);
  if (!signedIn) {
    const here = `/checkout/cart?items=${encodeURIComponent(items)}${store ? `&from=${store}` : ""}${single === "1" ? "&single=1" : ""}`;
    redirect(`/login?next=${encodeURIComponent(here)}`);
  }

  return (
    <div className="container-x py-5 sm:py-10">
      <CartCheckout items={items.slice(0, 1200)} store={store} single={single === "1"} />
    </div>
  );
}
