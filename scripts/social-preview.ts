// Draws a 1200 × 630 link preview: a headline, one dance frozen mid-movement
// with a fading trail behind every dancer, and the top two levels of that
// dance's structure over its timeline. `scripts/build-pages.ts` makes one for
// every dance during the build. To try a moment:
//
//   node scripts/social-preview.ts <dance-id> <time-in-phrases> <output.png>
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Resvg } from '@resvg/resvg-js';
import { dances } from '../src/dances/catalog.ts';
import { handPaths } from '../src/ui/hand-paths.ts';
import { phraseBeats, phraseSpans } from '../src/engine/phrase-structure.ts';
import { timelineTicks } from '../src/engine/timeline.ts';
import type { Dance, Dancer } from '../src/model.ts';

/** The moment pictured for each dance, in phrases from the start of its cycle:
 * a hand-picked instant where the dance's most recognizable movement shows. */
export const previewMoments: Record<string, number> = {
  'bourree': 5.6,
  'chapelloise': 7.45,
  'cercle': 11,
  'branle-de-noirmoutier': 5.5,
  'waltz': 1.5,
  'schottische': 1.6,
  'mazurka': 2.5,
  'hanter-dro': 1.5,
  'an-dro': 1.5,
  'tzadik-katamar': 6.5,
  'drumul-dracului': 2.5,
  'congo-de-captieux': 5.5,
};
export const siteName = 'Balfolk Molecules';
export const tagline = 'an interactive visualization of European folk dances';

// Text is set in Inter, bundled as a dev dependency, so previews do not depend
// on the fonts of the machine that builds them.
const require = createRequire(import.meta.url);
const font = {
  fontFiles: ['400Regular', '500Medium', '600SemiBold', '700Bold'].map(weight => require.resolve(`@expo-google-fonts/inter/${weight}/Inter_${weight}.ttf`)),
  loadSystemFonts: false,
  defaultFontFamily: 'Inter',
};
export const previewPng = (svg: string): Buffer => new Resvg(svg, { font }).render().asPng();
function textWidth(text: string, size: number, weight: number): number {
  const box = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="200"><text x="0" y="100" font-family="Inter" font-size="${size}" font-weight="${weight}">${escape(text)}</text></svg>`, { font }).getBBox();
  if (!box) throw new Error(`Cannot measure "${text}"`);
  return box.x + box.width;
}

const width = 1200, height = 630;
const teal = '#237c80', ochre = '#b36735', ink = '#292d32', muted = '#626b65', paper = '#fafaf8';
const colorOf = (d: Dancer) => d.role === 'follower' || d.front === 1 ? ochre : teal;
const round = (value: number) => Math.round(value * 100) / 100;
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** `headline` is what the preview is for: the whole site, or this one dance. */
export function previewSvg(dance: Dance, time: number, headline: 'site' | 'dance'): string {
  if (!(time >= 0 && time <= dance.duration)) throw new RangeError(`${dance.id}: time must be within 0–${dance.duration} phrases`);
  // The cycle before the pictured one supplies trails that reach back past time 0.
  const cycle = 1;
  const at = (moment: number) => moment < 0 ? dance.frame(moment + dance.duration, cycle - 1) : dance.frame(moment, cycle);
  const state = at(time);

  // Trails: the path each dancer took over most of the last phrase (short
  // enough that a swinging couple leaves arcs, not closed rings), as
  // overlapping discs that grow and darken toward the present position. Each
  // disc's opacity is scaled by the distance travelled since the previous one,
  // so the tint depends on the age of the trail and not on how fast the dancer
  // moved, and standing still leaves no dark blob.
  const trailPhrases = 0.8;
  const trails = state.dancers.map(dancer => {
    const sample = (samples: number) => Array.from({ length: samples + 1 }, (_, i) => {
      const pose = at(time - trailPhrases * (1 - i / samples)).dancers.find(d => d.id === dancer.id);
      if (!pose) throw new Error(`Dancer ${dancer.id} is missing from an earlier frame`);
      return pose;
    });
    // About one disc per three floor units, however far the dancer travelled.
    const travelled = sample(40).reduce((sum, pose, i, poses) => i ? sum + Math.hypot(pose.x - poses[i - 1]!.x, pose.y - poses[i - 1]!.y) : 0, 0);
    const samples = Math.max(38, Math.ceil(travelled / 3)), path = sample(samples);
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
  const left = 60, right = width - 60, bottom = 582;
  let score = '', top = bottom;
  if (dance.structure) {
    const structure = dance.structure.phrase, total = phraseBeats(structure);
    const x = (beat: number) => round(left + (right - left) * beat / total);
    const palette = ['#747aac', '#a17496', '#73899a', '#8b819e'];
    const spans = phraseSpans(structure);
    // The second level is shown only when every one of its names fits.
    const detailed = spans.filter(span => span.depth === 2).every(span => textWidth(span.name, 18, 500) <= (right - left) * span.beats / total - 20);
    const track = bottom;
    top = track - (detailed ? 96 : 52);
    const now = time / dance.duration * total;
    const halo = `stroke="${paper}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"`;
    const label = (name: string, size: number, weight: number, start: number, end: number, y: number, color: string) =>
      textWidth(name, size, weight) > end - start - 8 ? ''
        : `<text x="${(start + end) / 2}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" ${halo}>${escape(name)}</text>`;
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
      score += label(part.name, 22, 600, start, end, top + 35, color);
      for (const child of detailed ? spans.filter(span => span.depth === 2 && span.start >= part.start && span.start < part.start + part.beats) : []) {
        const a = x(child.start) + 3, b = x(child.start + child.beats) - 3;
        score += `<path d="M ${a + 3} ${top + 54} V ${top + 48} H ${b - 3} V ${top + 54}" fill="none" stroke="${color}" stroke-opacity="0.6" stroke-width="1.5"/>`;
        score += label(child.name, 18, 500, a, b, top + 78, color);
      }
    });
  }

  // The floor takes the right-hand side; the dance's own camera bounds are
  // fitted into the space above the structure.
  const [minX, minY, boxWidth, boxHeight] = (dance.viewBox ?? '-210 -200 420 400').split(/\s+/).map(Number) as [number, number, number, number];
  const floorHeight = 452, floorWidth = 520, scale = Math.min(floorHeight / boxHeight, floorWidth / boxWidth);
  const floor = `translate(${round(900 - (minX + boxWidth / 2) * scale)} ${round(8 + floorHeight / 2 - (minY + boxHeight / 2) * scale)}) scale(${round(scale)})`;

  // Headline: as large as fits beside the floor. A dance's alternative name,
  // given in brackets, goes on a line of its own.
  const [, name = dance.title, alias] = /^(.*?)(?: \((.*)\))?$/.exec(dance.title) ?? [];
  const title = headline === 'site' ? siteName : name;
  const room = 900 - floorWidth / 2 - 60 - 24;
  const titleSize = Math.floor(Math.min(66, 66 * room / textWidth(title, 66, 700)));
  const [firstLine, secondLine] = tagline.split(/ (?=of )/);
  let text = `<text x="58" y="128" font-size="${titleSize}" font-weight="700" fill="${ink}">${escape(title)}</text>`;
  if (headline === 'site') {
    text += `<text x="60" y="184" font-size="30" fill="${muted}">${firstLine}</text><text x="60" y="224" font-size="30" fill="${muted}">${secondLine}</text>`;
    text += `<text x="60" y="${top - 26}" font-size="28" font-weight="600" fill="${ink}">${escape(dance.title)}</text>`;
  } else {
    const y = alias ? 176 : 128;
    if (alias) text += `<text x="60" y="${y}" font-size="30" font-weight="500" fill="${ink}">${escape(alias)}</text>`;
    text += `<text x="60" y="${y + 60}" font-size="28" font-weight="600" fill="${muted}">${siteName}</text>`;
    text += `<text x="60" y="${y + 96}" font-size="24" fill="${muted}">${firstLine}</text><text x="60" y="${y + 128}" font-size="24" fill="${muted}">${secondLine}</text>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="Inter">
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
${text}
<g text-anchor="middle">${score}</g>
</svg>
`;
}

if (import.meta.main) {
  const [danceId, timeArgument, output] = process.argv.slice(2);
  const dance = dances.find(candidate => candidate.id === danceId);
  if (!dance || !output) throw new Error(`Usage: social-preview.ts <${dances.map(d => d.id).join('|')}> <time-in-phrases> <output.png>`);
  writeFileSync(output, previewPng(previewSvg(dance, Number(timeArgument), 'dance')));
}
