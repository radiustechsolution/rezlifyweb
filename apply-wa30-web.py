"""Checks a short link while it is typed, and holds saving until it is good."""
import re
import sys

LIB = 'src/lib/events.ts'
EDITOR = 'src/components/events/EventEditor.tsx'
pending = {}


def fail(why):
    print('FAILED: %s. Nothing was changed.' % why)
    sys.exit(1)


def swap(path, old, new):
    if pending[path].count(old) != 1:
        fail('%s does not look as expected near: %s' % (path, old.strip()[:70]))
    pending[path] = pending[path].replace(old, new)


for p in (LIB, EDITOR):
    try:
        pending[p] = open(p, encoding='utf-8').read()
    except OSError:
        fail('run this from the web folder (%s is missing)' % p)
if 'linkBlocked' in pending[EDITOR]:
    print('Already added.')
    sys.exit(0)

swap(LIB, 'export const removeEvent = ', 'export const checkShortLink = (code: string, event: string) => call<{ available: boolean; message: string }>(`/api/me/short-link?code=${encodeURIComponent(code)}&event=${event}`);\nexport const removeEvent = ')

pending[EDITOR], n = re.subn(r'import \{ useState \} from "react";', 'import { useEffect, useState } from "react";', pending[EDITOR])
if n != 1:
    fail('the imports in the editor have changed')
swap(EDITOR, 'import { ACCENTS, ', 'import { ACCENTS, checkShortLink, ')
swap(EDITOR, '  const set = (key: keyof typeof f) => ', '''  // A new short link has to be confirmed free before anything can be saved.
  const link = f.shortCode.replace(/^-+|-+$/g, "");
  const newLink = link !== "" && link !== (event.shortCode ?? "");
  const [linkCheck, setLinkCheck] = useState({ code: "", ok: false, message: "" });
  const [linkTry, setLinkTry] = useState(0);
  const checked = newLink && linkCheck.code === link;
  const linkBlocked = newLink && !(checked && linkCheck.ok);
  useEffect(() => {
    if (!newLink) return;
    let stale = false;
    const timer = setTimeout(() => {
      checkShortLink(link, event.id)
        .then((r) => { if (!stale) setLinkCheck({ code: link, ok: r.available, message: r.message }); })
        .catch(() => { if (!stale) setLinkCheck({ code: link, ok: false, message: "We couldn't check that link." }); });
    }, 400);
    return () => { stale = true; clearTimeout(timer); };
  }, [link, newLink, linkTry, event.id]);

  const set = (key: keyof typeof f) => ''')

swap(EDITOR, '            <span className="text-[12px] font-normal text-muted">Save, then use Share to send it. Changing it stops the old short link working.</span>\n',
     '''            {newLink && (
              <span role="status" className={cn("text-[12px] font-bold", !checked ? "text-muted" : linkCheck.ok ? "text-brand-500" : "text-red-600")}>
                {checked ? linkCheck.message : "Checking…"}
                {checked && !linkCheck.ok && <button type="button" className="ml-2 underline" onClick={(e) => { e.preventDefault(); setLinkCheck({ code: "", ok: false, message: "" }); setLinkTry((t) => t + 1); }}>Check again</button>}
              </span>
            )}
            <span className="text-[12px] font-normal text-muted">Save, then use Share to send it. Changing it stops the old short link working.</span>
''')

swap(EDITOR, '        <div className="sticky bottom-0 flex flex-wrap gap-2 border-t border-line bg-card py-3">\n',
     '''        <div className="sticky bottom-0 flex flex-wrap gap-2 border-t border-line bg-card py-3">
          {linkBlocked && <p className="m-0 w-full text-[13px] font-bold text-red-600">{checked ? "Fix or clear the short link to save." : "Checking the short link…"}</p>}
''')
for old in ('<button type="button" disabled={busy} className={primary} onClick={() => void save(',
            '<button type="button" disabled={busy} className={btn} onClick={() => void save()}>',
            '<button type="button" disabled={busy} className={btn} onClick={() => void save("closed")}>'):
    swap(EDITOR, old, old.replace('disabled={busy}', 'disabled={busy || linkBlocked}'))

for path, text in pending.items():
    open(path, 'w', encoding='utf-8').write(text)
print('Short link is now checked before saving.')
