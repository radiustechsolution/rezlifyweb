import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { safeUrl } from "../anchor/helpers";
import { Reveal } from "./motion";
import "./heroes.css";

/**
 * The tops of an Orbit website that are not sliding photos. All of them take the same photos, so an owner can
 * try one after another without adding anything again.
 */

/** The hero's photos, from its list or from a single one. */
export function heroPhotos(c: Record<string, unknown>): string[] {
  const many = Array.isArray(c.photos) ? c.photos.map(safeUrl).filter((u): u is string => !!u) : [];
  const one = safeUrl(c.photo);
  return many.length ? [...new Set(many)] : one ? [one] : [];
}

function Pic({ url, className, style }: { url?: string; className?: string; style?: CSSProperties }) {
  return (
    <div className={cn("or-pic", className)} style={style}>
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" />
      )}
    </div>
  );
}

export function Heroes({ look, photos, still, children }: { look: "or-split" | "or-wide" | "or-row" | "or-wall"; photos: string[]; still: boolean; children: ReactNode }) {
  // Where more places than photos, they come round again.
  const at = (i: number) => (photos.length ? photos[i % photos.length] : undefined);

  if (look === "or-split") {
    return (
      <div className="or-top or-top-split">
        <div className="or-top-words">{children}</div>
        <Pic url={at(0)} />
      </div>
    );
  }

  if (look === "or-wide") {
    return (
      <div className="or-top or-top-wide">
        <div className="or-top-words or-top-mid">{children}</div>
        <div className="or-w">
          <Pic url={at(0)} />
        </div>
      </div>
    );
  }

  if (look === "or-row") {
    const count = Math.min(5, Math.max(3, photos.length));
    return (
      <div className="or-top or-top-row">
        <div className="or-top-words or-top-mid">{children}</div>
        <div className="or-row-pics">
          {Array.from({ length: count }, (_, i) => (
            <Reveal key={i} still={still} delay={i * 0.1}>
              <Pic url={at(i)} />
            </Reveal>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="or-top or-top-wall">
      <div className="or-top-words">{children}</div>
      <div className="or-wall" aria-hidden="true">
        {[0, 1, 2].map((col) => (
          <div key={col} className="or-wall-col">
            {[0, 1, 2].map((row) => (
              <Pic key={row} url={at(col * 3 + row + (photos.length < 4 ? col : 0))} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
