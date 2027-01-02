import type { Dance, Dancer, HandReach, LiveFrame } from '../model.ts';
import { countedSupport } from '../engine/rhythm.ts';
import { label } from '../utils/label.ts';
import { gavottePhrase } from './structures.ts';

// Gavotte de Grenoble, the slow balfolk form of the Gavotte de l'Aven. Short
// lines hold forearms and go clockwise round the room, one step every eight
// counts. Dancers count from 1; the code counts from 0:
//   1 2 3  left, right, left; the free right foot circles on 4
//   5 6 7  right behind, left back, right forward; hang on 8
// Think of the dancer's own body: a long glide and a slow swing back. One push late
// in 8 and the line sails forward and left on it like a boat. The left foot is down
// from 3 until nearly 6; the body floats over it on 4 while the free foot circles,
// swings straight back, away from where it faces, through 5 and 6, comes a little
// forward on 7, and hangs still on 8.
// Films, numbers and the other way to dance 6, which is a switch:
// docs/gavotte-de-grenoble.md. 60 units are a metre.
const metre = 60;
export const stepCounts = 8;
const repeats = 4;
/** Shoulder to shoulder, forearms joined: 0.6 m. */
const spacing = 0.6 * metre;
/** Middle of the lines to the middle of the room, for the usual five lines or fewer. */
export const radius = 124;
export const lineCount = 5;
export const lineLength = 4;
/** How far everyone faces left of the centre, in degrees. At 0 the lines would be
 * arcs of one circle, at 90 rows marching round the room. Dancers mostly face where
 * they go, one line behind the next. */
export const tilt = 55;
export const contacts = [0, 1, 2, 4, 5, 6] as const;

/** Changes of speed, in metres a count: when each begins, how long it takes. */
type Change = readonly [start: number, duration: number, by: number];
const forwardSpeed: readonly Change[] = [
  [-0.95, 1.3, 0.53], // one push into the first left foot
  [0.3, 1.9, -0.09], // the line sails on it, losing a little way
  // The body glides until it stands over the left foot, floats, and swings back like
  // a pendulum while the right foot sets behind: one slow change, not a stop and a shove.
  [1.6, 3, -0.67],
  [4.5, 2, 0.34], // the left foot takes the weight and the swing turns forward
  [6, 1.2, -0.11], // to the hang on 8, still
];
/** Toward the leading end of the line, which never slides back. */
const leftSpeed: readonly Change[] = [[-0.95, 1.3, 0.2], [1.6, 3, -0.15], [6, 1.2, -0.05]];
/** As some teachers show it: left forward on 6. Counts 1 to 4 are the same; then the line
 * comes almost to rest over the foot behind and goes on, so each step gains more floor. */
const onwardSpeed: readonly Change[] = [[-0.95, 1.3, 0.53], [0.3, 1.9, -0.09], [1.6, 2.8, -0.53], [4.3, 1.5, 0.18], [6, 1.2, -0.09]];
/** Distance gained by a unit change of speed that eases in over one unit. */
const eased = (u: number) => u <= 0 ? 0 : u < 1 ? u ** 3 - u ** 4 / 2 : u - 0.5;
/** Distance for a repeating speed, less its average: zero after every step. The
 * steps before and after count too, because the pick up into 1 begins on 8. */
function swing(changes: readonly Change[], count: number): number {
  const distance = (at: number) => changes.reduce((sum, [start, duration, by]) =>
    sum + by * duration * [-1, 0, 1].reduce((total, step) => total + eased((at + step * stepCounts - start) / duration), 0), 0);
  const local = ((count % stepCounts) + stepCounts) % stepCounts;
  return distance(local) - distance(0) - (distance(stepCounts) - distance(0)) * local / stepCounts;
}
const turn = tilt * Math.PI / 180;
/** Metres forward in one step. Going left in proportion keeps the line on its circle. */
const stride = 1.17, onwardStride = 1.7;
/** One step takes the middle of a line about 1.5 m along the room. */
export const stepLength = stride / Math.sin(turn);
const forward = (count: number, onward: boolean) => onward ? onwardStride * count / stepCounts + swing(onwardSpeed, count) : stride * count / stepCounts + swing(forwardSpeed, count);
const left = (count: number, onward: boolean) => (onward ? onwardStride : stride) / Math.tan(turn) * count / stepCounts + swing(leftSpeed, count);
/** Metres along the room. */
const along = (count: number, onward: boolean) => forward(count, onward) * Math.sin(turn) + left(count, onward) * Math.cos(turn);
/** Metres toward the centre. */
const inward = (count: number, onward: boolean) => forward(count, onward) * Math.cos(turn) - left(count, onward) * Math.sin(turn);

/** More lines need a larger room, so that nobody has to hurry or squeeze in. */
const roomFor = (lines: number) => radius * Math.max(1, lines / lineCount);

export function gavotteFrame(time: number, cycle = 0, lines = lineCount, onward = false): LiveFrame {
  const ring = roomFor(lines);
  const count = (cycle * repeats + Math.max(0, Math.min(repeats, time))) * stepCounts;
  const support = (at: number) => countedSupport(at, contacts, stepCounts, 0.45, -1);
  const dancers: Dancer[] = [];
  const hands: HandReach[] = [];
  // Clockwise on the floor is a dancer's left while facing in.
  const length = (lineLength - 1) * spacing;
  for (let line = 0; line < lines; line++) {
    const middle = line * 2 * Math.PI / lines - 1.7;
    for (let place = 0; place < lineLength; place++) {
      const slot = dancers.length;
      const around = middle + along(count, onward) * metre / ring;
      const depth = ring - inward(count, onward) * metre;
      const offset = length / 2 - place * spacing;
      const facing = around - Math.PI / 2 - turn, side = facing - Math.PI / 2;
      dancers.push({
        id: label(slot), slot, angle: facing * 180 / Math.PI, weight: support(count),
        x: depth * Math.cos(around) + offset * Math.sin(side),
        y: depth * Math.sin(around) - offset * Math.cos(side),
      });
      if (place > 0) hands.push({ dancers: [slot - 1, slot], reach: 1, arch: -8 });
    }
  }
  return { dancers, hands, weight: support(count), section: 0, ring, view: (ring + 64) / (radius + 64) };
}

const link = (url: string, text: string) => `<a href="${url}" target="_blank" rel="noreferrer">${text}</a>`;
export const gavotteDance: Dance = {
  id: 'gavotte-de-grenoble', category: 'chain', title: 'Gavotte de Grenoble',
  aliases: ['Gavotte caresse'],
  origin: 'Balfolk; slowed from the Gavotte de l’Aven of southern Finistère, Brittany',
  description: 'Short lines go clockwise round the room: three slow steps, a hang, then back and on.',
  group: { unit: 'line', usual: lineCount, min: 1, max: 8, round: true },
  duration: repeats, countsPerPhrase: stepCounts, millisecondsPerPhrase: 5000, contacts,
  sections: [{ name: 'Basic step', start: 0, duration: repeats, detail: 'Left, right, left along the room; the right foot circles on 4. Right behind, left back, right forward; hang on 8.' }],
  phrases: Array<string>(repeats).fill('Left, right, left, circle · right behind, left back, right forward, hang'),
  guides: `<circle class="guide" r="${radius}"/>`,
  note: '1 2 3, hang · 5 6 7, hang · Lines of four, clockwise.',
  sources: `${link('https://www.accrofolk.net/danses-folks/gavotte', 'Steps: AccroFolk')} · ${link('https://de.wikibooks.org/wiki/Anleitung_bretonische_T%C3%A4nze/Gavotte_Caresse', 'Steps and hold: Wikibooks, Gavotte Caresse')} · ${link('https://www.youtube.com/watch?v=IzMT-x1cHJg', 'Film: Bagaretta')} · The movement follows dancers tracked in thirteen films. On 6 they step back, as drawn; written steps and some teachers put the left foot forward there. The circle of the free foot and the forearm hold are not drawn. The size of the room and the distance between lines are schematic.`,
  frame: gavotteFrame,
  options: [{ key: 'six', label: 'Left foot forward on six', ways: [{ value: 'forward', label: 'Forward' }] }],
  vary: () => ({
    frame: (time, cycle, lines) => gavotteFrame(time, cycle, lines, true),
    structure: { phrase: gavottePhrase(true), note: 'One step is eight counts.' },
  }),
};
