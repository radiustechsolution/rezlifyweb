import { NextResponse, type NextRequest } from "next/server";
import { getEvent } from "@/lib/server/events";

/** The flyer artwork, served from our own address so a guest's finished picture can be saved. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const event = await getEvent((await params).slug);
  const url = event && event !== "down" ? event.flyer?.artUrl : null;
  if (!url) return NextResponse.json({ message: "Not found." }, { status: 404 });
  const res = await fetch(url, { cache: "no-store" }).catch(() => null);
  const type = res?.headers.get("content-type") ?? "";
  if (!res?.ok || !type.startsWith("image/")) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return new NextResponse(res.body, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff" } });
}
