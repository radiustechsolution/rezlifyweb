import QRCode from "qrcode";
import { NextResponse, type NextRequest } from "next/server";

/** The QR picture inside a ticket email. It holds the same address as the ticket page itself. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string; code: string }> }) {
  const { slug, code } = await params;
  if (!/^[a-z0-9-]{1,200}$/i.test(slug) || !/^[A-Z0-9]{6,20}$/.test(code)) return new NextResponse("Not found.", { status: 404 });
  const png = await QRCode.toBuffer(`${request.nextUrl.origin}/e/${slug}?t=${code}`, { width: 480, margin: 1 });
  return new NextResponse(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=31536000, immutable" } });
}
