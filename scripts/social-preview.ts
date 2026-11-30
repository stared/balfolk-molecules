// Draws the 1200 × 630 link preview as an SVG: the site's title, one dance
// frozen mid-movement with a fading trail behind every dancer, and that
// dance's name above the top two levels of its structure and its timeline.
//
//   node scripts/social-preview.ts [dance-id] [time-in-phrases] [font] > preview.svg
//
// Rasterize the SVG at 1200 × 630 (for example with headless Chrome) into
// public/social-preview.png. Fonts are resolved on the rasterizing machine.
import { dances } from '../src/dances/catalog.ts';
import { handPaths } from '../src/ui/hand-paths.ts';
import { phraseBeats, phraseSpans } from '../src/engine/phrase-structure.ts';
import { timelineTicks } from '../src/engine/timeline.ts';
import type { Dancer } from '../src/model.ts';

const [danceId = 'cercle', timeArgument = '11', fontArgument = 'system'] = process.argv.slice(2);
// Typefaces to choose between; each is [headline, everything else].
const fonts: Record<string, [string, string]> = {
  system: ["system-ui, -apple-system, 'Segoe UI', sans-serif", "system-ui, -apple-system, 'Segoe UI', sans-serif"],
  helvetica: ["'Helvetica Neue', Helvetica, Arial, sans-serif", "'Helvetica Neue', Helvetica, Arial, sans-serif"],
  serif: ["Charter, 'Iowan Old Style', Georgia, serif", "'Helvetica Neue', Helvetica, Arial, sans-serif"],
};
const font = fonts[fontArgument];
if (!font) throw new Error(`Unknown font "${fontArgument}"; expected one of ${Object.keys(fonts).join(', ')}`);
const dance = dances.find(candidate => candidate.id === danceId);
if (!dance) throw new Error(`Unknown dance "${danceId}"; expected one of ${dances.map(d => d.id).join(', ')}`);
const time = Number(timeArgument);
if (!(time >= 0 && time <= dance.duration)) throw new RangeError(`Time must be within 0–${dance.duration} phrases`);

const width = 1200, height = 630;
const teal = '#237c80', ochre = '#b36735', ink = '#292d32', muted = '#626b65', paper = '#fafaf8';
const colorOf = (d: Dancer) => d.role === 'follower' || d.front === 1 ? ochre : teal;
const round = (value: number) => Math.round(value * 100) / 100;

// The cycle before the pictured one supplies trails that reach back past time 0.
const cycle = 1;
const at = (moment: number) => moment < 0 ? dance.frame(moment + dance.duration, cycle - 1) : dance.frame(moment, cycle);
const state = at(time);

// Trails: the path each dancer took over most of the last phrase (short enough
// that a swinging couple leaves arcs, not closed rings), as short
// overlapping discs that grow and darken toward the present position. Each
// disc's opacity is scaled by the distance travelled since the previous one,
// so the tint depends on the age of the trail and not on how fast the dancer
// moved, and standing still leaves no dark blob.
const trailPhrases = 0.8, samples = 38;
const trails = state.dancers.map(dancer => {
  const path = Array.from({ length: samples + 1 }, (_, i) => {
    const pose = at(time - trailPhrases * (1 - i / samples)).dancers.find(d => d.id === dancer.id);
    if (!pose) throw new Error(`Dancer ${dancer.id} is missing from an earlier frame`);
    return pose;
  });
  return path.slice(1).map((pose, i) => {
    const age = (i + 1) / samples, previous = path[i]!;
    const radius = 2 + 10 * age ** 1.5, tint = 0.04 + 0.5 * age ** 2;
    const opacity = 1 - (1 - tint) ** (Math.hypot(pose.x - previous.x, pose.y - previous.y) / (2 * radius));
    return opacity < 0.01 ? '' : `<circle cx="${round(pose.x)}" cy="${round(pose.y)}" r="${round(radius)}" fill="${colorOf(dancer)}" fill-opacity="${round(opacity)}"/>`;
  }).join('');
}).join('\n');

const arms = state.hands.map(hand => {
  const from = state.dancers[hand.dancers[0]]!, to = state.dancers[hand.dancers[1]]!;
  const paths = handPaths(from, to, hand);
  return [from, to].map((dancer, side) => `<path d="${paths[side]}" stroke="${colorOf(dancer)}"/>`).join('');
}).join('\n');

const bodies = state.dancers.map(d => `<g transform="translate(${round(d.x)} ${round(d.y)}) rotate(${round(d.angle)})">
  <circle r="14" fill="${colorOf(d)}"/>
  <g transform="rotate(${round(d.gazeAngle ?? 0)})" fill="#fff"><circle cx="-4" cy="-9" r="2.5"/><circle cx="4" cy="-9" r="2.5"/><g fill="#171b1b"><circle cx="-4" cy="-9.8" r="1.2"/><circle cx="4" cy="-9.8" r="1.2"/></g></g>
</g>`).join('\n');

// Structure: the two levels below the whole cycle. Finer steps are left out,
// since they cannot be read at link-preview size. Below it is the app's own
// timeline at twice its size: beat ticks, the elapsed part and the playhead.
const structure = dance.structure?.phrase;
const left = 60, right = width - 60, top = 486, track = top + 96;
let score = '';
if (structure) {
  const total = phraseBeats(structure);
  const x = (beat: number) => round(left + (right - left) * beat / total);
  const palette = ['#747aac', '#a17496', '#73899a', '#8b819e'];
  const spans = phraseSpans(structure);
  const now = time / dance.duration * total;
  const halo = `stroke="${paper}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"`;
  const fits = (label: string, size: number, room: number) => label.length * size * 0.56 < room;
  score += `<rect x="${left}" y="${track}" width="${round(x(now) - left)}" height="16" fill="#e2e3ea"/>`;
  for (const tick of timelineTicks(dance)) {
    const [tall, wide, color, opacity] = tick.kind === 'section' ? [16, 4, paper, 1] : tick.kind === 'phrase' ? [12, 2, '#aaaeba', 1]
      : tick.kind === 'beat' ? [10, 2, '#aaaeba', 0.65] : [6, 2, '#aaaeba', 0.55];
    score += `<rect x="${round(x(tick.beat) - wide / 2)}" y="${track}" width="${wide}" height="${tall}" fill="${color}" fill-opacity="${opacity}"/>`;
  }
  score += `<path d="M ${x(now)} ${top - 8} V ${track + 22}" stroke="#505568" stroke-width="3"/>`;
  spans.filter(span => span.depth === 1).forEach((part, index) => {
    const color = palette[index % palette.length]!, start = x(part.start) + 3, end = x(part.start + part.beats) - 3;
    score += `<path d="M ${start} ${top + 8} V ${top} H ${end} V ${top + 8}" fill="none" stroke="${color}" stroke-width="2"/>`;
    if (fits(part.name, 23, end - start)) score += `<text x="${(start + end) / 2}" y="${top + 35}" font-size="22" font-weight="600" fill="${color}" ${halo}>${part.name}</text>`;
    for (const child of spans.filter(span => span.depth === 2 && span.start >= part.start && span.start < part.start + part.beats)) {
      const a = x(child.start) + 3, b = x(child.start + child.beats) - 3;
      score += `<path d="M ${a + 3} ${top + 54} V ${top + 48} H ${b - 3} V ${top + 54}" fill="none" stroke="${color}" stroke-opacity="0.6" stroke-width="1.5"/>`;
      if (fits(child.name, 19, b - a)) score += `<text x="${(a + b) / 2}" y="${top + 78}" font-size="18" font-weight="500" fill="${color}" ${halo}>${child.name}</text>`;
    }
  });
}

// The floor takes the right-hand side; the dance's own camera bounds are
// fitted into the space above the structure.
const [minX, minY, boxWidth, boxHeight] = (dance.viewBox ?? '-210 -200 420 400').split(/\s+/).map(Number) as [number, number, number, number];
const floorHeight = 452, scale = floorHeight / boxHeight;
const floor = `translate(${round(900 - (minX + boxWidth / 2) * scale)} ${round(8 + floorHeight / 2 - (minY + boxHeight / 2) * scale)}) scale(${round(scale)})`;

process.stdout.write(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="${font[1]}">
<style>.guide{fill:none;stroke:#d3d7d2;stroke-width:0.8;stroke-dasharray:3 6}</style>
<rect width="${width}" height="${height}" fill="${paper}"/>
<g transform="${floor}">
${dance.guides}
<path d="M -5 0 H 5 M 0 -5 V 5" fill="none" stroke="#aaaead" stroke-width="0.8"/>
<g>
${trails}
</g>
<g fill="none" stroke-width="1.2" stroke-linecap="round">
${arms}
</g>
${bodies}
</g>
<text x="58" y="128" font-size="66" font-weight="700" font-family="${font[0]}" fill="${ink}">Balfolk Molecules</text>
<text x="60" y="184" font-size="30" fill="${muted}">an interactive visualization</text>
<text x="60" y="224" font-size="30" fill="${muted}">of European folk dances</text>
<text x="60" y="${top - 26}" font-size="28" font-weight="600" fill="${ink}">${dance.title}</text>
<g text-anchor="middle">${score}</g>
</svg>
`);
