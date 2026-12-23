"""The guest navbar on the "I will be attending" page."""
import sys

BAR = 'src/components/events/TopBar.tsx'
MAKER = 'src/components/events/FlyerMaker.tsx'
pending = {}


def fail(why):
    print('FAILED: %s. Nothing was changed.' % why)
    sys.exit(1)


def swap(path, old, new):
    if pending[path].count(old) != 1:
        fail('%s does not look as expected near: %s' % (path, old.strip()[:70]))
    pending[path] = pending[path].replace(old, new)


for p in (BAR, MAKER):
    try:
        pending[p] = open(p, encoding='utf-8').read()
    except OSError:
        fail('run this from the web folder (%s is missing)' % p)
if 'TopBar' in pending[MAKER]:
    print('Already added.')
    sys.exit(0)

swap(BAR, 'export function TopBar({ event, p, width, action, onAction }: { event: EventView; p: Paint; width: string; action: string | null; onAction: () => void }) {',
     '''export function TopBar({ event, p, width, action, onAction, path, home }: { event: EventView; p: Paint; width: string; action: string | null; onAction: () => void; path?: string; home?: string }) {''')
swap(BAR, 'const url = new URL(shareLink(event), window.location.origin).toString();', 'const url = new URL(path ?? shareLink(event), window.location.origin).toString();')
swap(BAR, '<span className="min-w-0 flex-1 truncate text-[15px] font-extrabold">{event.title}</span>',
     '''<span className="min-w-0 flex-1 truncate text-[15px] font-extrabold">{home ? <a href={home} className="text-inherit no-underline">{event.title}</a> : event.title}</span>''')

swap(MAKER, 'import { paint } from "./EventDesigns";\n', 'import { paint } from "./EventDesigns";\nimport { TopBar } from "./TopBar";\n')
swap(MAKER, 'import Link from "next/link";\n', 'import { useRouter } from "next/navigation";\n')
swap(MAKER, '  const p = paint(event);\n', '  const p = paint(event);\n  const router = useRouter();\n')
# A flyer on its own has no registration page behind it.
swap(MAKER, '      <main className="mx-auto grid max-w-md gap-4">\n        {event.kind === "flyer" ? <p className="m-0 text-sm font-bold">{event.title}</p> : <Link href={`/e/${event.slug}`} className="text-sm font-bold underline">← {event.title}</Link>}\n',
     '''      <TopBar
        event={event}
        p={p}
        width="max-w-md"
        path={`/e/${event.slug}/flyer`}
        home={event.kind === "flyer" ? undefined : `/e/${event.slug}`}
        action={event.kind === "flyer" ? null : registered ? (event.kind === "event" ? "My ticket" : null) : event.closedReason ? null : event.kind === "event" && event.tickets.length ? "Get ticket" : "Register"}
        onAction={() => router.push(`/e/${event.slug}`)}
      />
      <main className="mx-auto grid max-w-md gap-4">
''')

for path, text in pending.items():
    open(path, 'w', encoding='utf-8').write(text)
print('Navbar added to the "I will be attending" page.')
