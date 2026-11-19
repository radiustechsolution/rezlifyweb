import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderReceipt } from "@/components/orders/OrderReceipt";

export const metadata: Metadata = {
  title: "Receipt",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

export default async function OrderReceiptPage({ params }: Props) {
  const { id } = await params;
  if (!/^[0-9A-Za-z]{26}$/.test(id)) notFound();

  return (
    <div className="container-x py-6 sm:py-10">
      <OrderReceipt id={id} />
    </div>
  );
}
