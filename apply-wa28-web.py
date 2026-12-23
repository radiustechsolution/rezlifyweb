"""The organiser's sender name and reply address for ticket emails."""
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
if 'senderName' in pending[LIB]:
    print('Already added.')
    sys.exit(0)

swap(LIB, '  contactPhone?: string | null;\n', '  contactPhone?: string | null;\n  senderName?: string | null;\n  replyTo?: string | null;\n')
swap(EDITOR, '    subtitle: event.subtitle ?? "",\n', '    subtitle: event.subtitle ?? "",\n    senderName: event.senderName ?? "",\n    replyTo: event.replyTo ?? "",\n')
swap(EDITOR, '        subtitle: f.subtitle.trim() || null,\n', '        subtitle: f.subtitle.trim() || null,\n        sender_name: f.senderName.trim() || null,\n        reply_to: f.replyTo.trim() || null,\n')
anchor = '"Email a confirmation to people who respond"}</span>\n          </label>\n'
swap(EDITOR, anchor, anchor + '''          {sendEmail && (
            <div className="grid gap-3 rounded-[12px] border border-line p-3">
              <label className={label}>Emails come from
                <input className={input} value={f.senderName} onChange={set("senderName")} maxLength={60} placeholder="Your name or organisation" />
                <span className="text-[12px] font-normal text-muted">{f.senderName.trim() ? `Guests see “${f.senderName.trim()}${f.senderName.toLowerCase().includes("rezlify") ? "" : " via Rezlify"}”.` : "Left empty, guests see Rezlify."}</span>
              </label>
              <label className={label}>Replies go to
                <input className={input} type="email" value={f.replyTo} onChange={set("replyTo")} maxLength={160} placeholder="you@example.com" />
              </label>
            </div>
          )}
''')

for path, text in pending.items():
    open(path, 'w', encoding='utf-8').write(text)
print('Sender name and reply address added.')
