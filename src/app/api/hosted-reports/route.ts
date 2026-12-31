import { NextResponse, type NextRequest } from "next/server";
import { clientIp, laravel } from "@/lib/server/laravel";

/** POST /api/hosted-reports : anyone can report a website. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  try {
    const res = await laravel("/hosted-reports", { method: "POST", body, ip: clientIp(request.headers) });
    const data = await res.json().catch(() => ({ message: "Something went wrong. Please try again." }));
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ message: "We can't reach the server right now. Please try again in a moment." }, { status: 503 });
  }
}
