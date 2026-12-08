import { NextResponse } from "next/server";
import { API_URL } from "@/lib/server/laravel";

/** GET /api/site-templates : the finished website designs, for the picker. No sign-in needed. */
export async function GET() {
  try {
    const res = await fetch(`${API_URL}/site-templates`, { headers: { Accept: "application/json" }, next: { revalidate: 300 } });
    const body = await res.json().catch(() => ({}));
    return NextResponse.json(body, { status: res.status });
  } catch {
    return NextResponse.json({ message: "We couldn't load the designs. Please try again." }, { status: 503 });
  }
}
