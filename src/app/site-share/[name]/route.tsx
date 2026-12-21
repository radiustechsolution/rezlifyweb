import { ImageResponse } from "next/og";
import { getPublishedSite } from "@/lib/server/sites";
import { heroPhoto } from "@/lib/server/site-seo";

/** The picture shown when a business website is shared: its hero photo, name and tagline. */
export const revalidate = 3600;

const SIZE = { width: 1200, height: 630 };

/** A photo as a data address, only if it is a JPEG or PNG under 4 MB (the image maker can't read other kinds). */
async function photoData(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(jpeg|png)/.test(type)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 4_000_000) return null;
    return `data:${type.split(";")[0]};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const found = await getPublishedSite(name);
  if (found.kind !== "site") return new Response("Not found", { status: 404 });
  const { site } = found;
  const photo = await photoData(heroPhoto(site));
  const logo = await photoData(site.logoPath && /^https?:\/\//.test(site.logoPath) ? site.logoPath : null);
  const title = site.title.length > 60 ? `${site.title.slice(0, 57)}…` : site.title;
  const tagline = (site.tagline ?? "").slice(0, 120);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0b0f0e", color: "#ffffff" }}>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={1200} height={630} style={{ position: "absolute", inset: 0, width: 1200, height: 630, objectFit: "cover" }} />
        )}
        <div style={{ position: "absolute", inset: 0, display: "flex", background: photo ? "rgba(0,0,0,0.52)" : "#0b0f0e" }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "64px 72px", width: "100%" }}>
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" width={96} height={96} style={{ width: 96, height: 96, objectFit: "contain", borderRadius: 18, marginBottom: 28 }} />
          )}
          <div style={{ display: "flex", fontSize: 72, fontWeight: 800, letterSpacing: -2, lineHeight: 1.05 }}>{title}</div>
          {tagline && <div style={{ display: "flex", marginTop: 18, fontSize: 32, color: "rgba(255,255,255,0.85)", lineHeight: 1.3 }}>{tagline}</div>}
          <div style={{ display: "flex", marginTop: 32, fontSize: 26, color: "rgba(255,255,255,0.7)" }}>{`${site.name}.rezlify.com`}</div>
        </div>
      </div>
    ),
    { ...SIZE, headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" } },
  );
}
