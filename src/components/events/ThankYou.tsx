import { RichText } from "./RichText";
import type { Paint } from "./EventDesigns";

/** The organiser's thank-you message, set out as a note that is easy to read. */
export function ThankYou({ text, p }: { text: string; p: Paint }) {
  return (
    <div className="rounded-[18px] border p-5 text-left" style={{ borderColor: p.line }}>
      <RichText text={text} className="text-[15px] leading-relaxed" />
    </div>
  );
}
