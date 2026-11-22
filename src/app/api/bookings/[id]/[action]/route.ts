import { NextResponse, type NextRequest } from "next/server";
import { forwardToLaravel } from "@/lib/server/proxy";

type Ctx = { params: Promise<{ id: string; action: string }> };

const ACTIONS = ["accept", "discuss", "decline", "cancel", "invoice", "pay", "simulate-payment", "done", "confirm", "dispute", "refund", "deliveries", "changes", "upload-url"];

/**
 * POST /api/bookings/{id}/accept | discuss | decline | cancel | invoice | pay | done | confirm | dispute | refund
 * | deliveries | changes | upload-url (simulate-payment: local testing)
 */
export async function POST(request: NextRequest, { params }: Ctx) {
  const { id, action } = await params;
  if (!/^[0-9A-Za-z]{26}$/.test(id) || !ACTIONS.includes(action)) {
    return NextResponse.json({ message: "Not found." }, { status: 404 });
  }
  return forwardToLaravel(request, `/bookings/${id}/${action}`, { method: "POST", body: await request.text() });
}
