"""One ticket per booking unless the organiser allows more."""
import sys

FILES = {'src/components/events/EventEditor.tsx': 'event.maxPerBooking ?? ', 'src/components/events/PublicEvent.tsx': 'event.maxPerBooking ?? '}
pending = {}
for p, start in FILES.items():
    try:
        s = open(p, encoding='utf-8').read()
    except OSError:
        print('FAILED: run this from the web folder (%s is missing). Nothing was changed.' % p)
        sys.exit(1)
    if start + '1' in s:
        continue
    if s.count(start + '5') != 1:
        print('FAILED: %s does not look as expected. Nothing was changed.' % p)
        sys.exit(1)
    pending[p] = s.replace(start + '5', start + '1')
for p, s in pending.items():
    open(p, 'w', encoding='utf-8').write(s)
print('Editor and event page now default to one.')
