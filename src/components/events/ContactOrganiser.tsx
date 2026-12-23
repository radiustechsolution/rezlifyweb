/** A WhatsApp chat with the organiser, when they have chosen to offer one. */
export function ContactOrganiser({ phone, title, line }: { phone?: string | null; title: string; line: string }) {
  if (!phone) return null;
  return (
    <a href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello, I have a question about ${title}.`)}`} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center rounded-full border px-5 text-center text-[14px] font-bold no-underline" style={{ borderColor: line }}>
      Contact organiser on WhatsApp
    </a>
  );
}
