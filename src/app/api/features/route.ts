import { NextResponse } from "next/server";
import { getFeatures } from "@/lib/server/features";

/** GET /api/features: which optional parts are switched on (for buttons that live in the browser). */
export async function GET() {
  return NextResponse.json(await getFeatures(), { headers: { "Cache-Control": "public, max-age=60" } });
}
