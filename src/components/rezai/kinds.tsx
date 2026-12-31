/** The four starting points, with their drawings. */

export const KINDS = [
  {
    name: "Business",
    what: "Shops, food, beauty, services",
    ask: "A website for my hair salon in Akure, with prices and booking on WhatsApp.",
    art: '<path d="M92 92v74h136V92"/><path d="M80 92l16-42h128l16 42a20 20 0 0 1-40 0 20 20 0 0 1-40 0 20 20 0 0 1-40 0 20 20 0 0 1-40 0z"/><path d="M142 166v-34h36v34"/><path class="n" d="M70 166h180"/>',
  },
  {
    name: "Organisation",
    what: "Churches, schools, NGOs, events",
    ask: "A website for our church with service times, sermons and giving.",
    art: '<circle cx="160" cy="72" r="24"/><path d="M118 162a42 48 0 0 1 84 0z"/><circle cx="98" cy="96" r="17"/><path d="M68 162a30 34 0 0 1 56-16l-8 16z"/><circle cx="222" cy="96" r="17"/><path d="M252 162a30 34 0 0 0-56-16l8 16z"/>',
  },
  {
    name: "Personal",
    what: "Portfolio, CV, wedding, blog",
    ask: "A portfolio website showing my best work.",
    art: '<rect x="76" y="52" width="168" height="112" rx="16"/><circle cx="124" cy="94" r="18"/><path d="M98 142a26 24 0 0 1 52 0z"/><path class="n" d="M172 88h46M172 108h46M172 128h28"/>',
  },
  {
    name: "Others",
    what: "Anything else, in your words",
    ask: "",
    art: '<path d="M160 40c8 42 22 56 62 62-40 6-54 20-62 62-8-42-22-56-62-62 40-6 54-20 62-62z"/><circle class="d" cx="228" cy="52" r="6"/><circle class="d" cx="94" cy="154" r="4"/>',
  },
] as const;

const SKY = [[46, 44, 2.5], [278, 58, 3], [58, 152, 2], [262, 156, 2.5], [104, 30, 1.8], [222, 24, 2], [292, 112, 1.8], [30, 100, 2]];

export function Illustration({ art }: { art: string }) {
  return (
    <svg className="ill" viewBox="0 0 320 200" aria-hidden="true">
      <g className="sky">
        {SKY.map(([x, y, r]) => (
          <circle className="d" key={x} cx={x} cy={y} r={r} />
        ))}
      </g>
      {/* Our own fixed drawings from the list above, never anything typed by a person. */}
      <g className="art" dangerouslySetInnerHTML={{ __html: art }} />
    </svg>
  );
}
