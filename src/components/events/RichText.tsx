import { blocks, pieces } from "@/lib/rich-text";

const line = (text: string) => pieces(text).map((piece, i) => (i % 2 ? <strong key={i} className="font-extrabold">{piece}</strong> : piece));

/** A description with its headings, lists and bold words. */
export function RichText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`grid gap-3 break-words ${className}`}>
      {blocks(text).map((b, i) => {
        if (b.type === "heading") return <h2 key={i} className="m-0 mt-1 text-[18px] font-extrabold leading-snug">{line(b.text)}</h2>;
        if (b.type === "list") {
          const List = b.ordered ? "ol" : "ul";
          return (
            <List key={i} className={`m-0 grid gap-1.5 pl-5 ${b.ordered ? "list-decimal" : "list-disc"}`}>
              {b.items.map((item, n) => (
                <li key={n} className="pl-1">{line(item)}</li>
              ))}
            </List>
          );
        }
        return (
          <p key={i} className="m-0">
            {b.lines.map((text, n) => (
              <span key={n}>
                {n > 0 && <br />}
                {line(text)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
