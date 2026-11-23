import type { NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

/** POST /api/orders/cart { items, delivery_method, delivery_note? } : one order for a store's cart */
export async function POST(request: NextRequest) {
  return forwardToLaravel(request, "/orders/cart", { method: "POST", body: await request.text() });
}
