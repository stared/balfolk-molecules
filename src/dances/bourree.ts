import { itemAt } from '../utils/indexed.ts';
// Choreography: https://www.folkabourk.fr/apprendre — Bourrée bancale version simple (à 6).
// Step reference: https://dansetrad.fr/fiches/fiches_pdf/Bourree_du_Berry.pdf
import { rhythmAt, phraseTravel, stepTravel, blend } from '../engine/rhythm.ts';
import type { Rhythm } from '../engine/rhythm.ts';
import type { Dancer, HandReach, DanceSection } from '../model.ts';
type Point = [number, number];
export interface DanceFrame {
  section: 0 | 1;
  label: string;
  dancers: Dancer[];
  hands: HandReach[];
  rhythm: Rhythm;
}
export const slots: Point[] = [[-120, -120], [0, -120], [120, -120], [120, 120], [0, 120], [-120, 120]];
export const sections: DanceSection[] = [
  { name: 'Lines', start: 0, duration: 4, detail: 'Approach → right-end dancers change lines → retreat · × 4' },
  { name: 'Crossings', start: 4, duration: 4, detail: 'Edges: approach · meet · pass · turn / Middles: forward · turn · backward' },
];
export const duration = 8;
const mod = (n: number, base = 6) => ((n % base) + base) % base;
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const scale = ([x, y]: Point, amount: number): Point => [x * amount, y * amount];
const rotate = ([x, y]: Point, angle: number): Point => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
const facing = ([x, y]: Point) => Math.atan2(-x, y) * 180 / Math.PI;
const heading = ([x, y]: Point) => Math.atan2(x, -y) * 180 / Math.PI;
const lerpAngle = (a: number, b: number, t: number) => a + (mod(b - a + 180, 360) - 180) * t;
const rowAngle = (slot: number) => itemAt(slots, slot)[1] < 0 ? 180 : 0;
const corners = [0, 2, 3, 5];
/** How far passing corner dancers turn to each other, in degrees. */
const towardEachOther = 70;

/** `stay`: in the lines everybody goes forward and back in their own place, as some groups do. */
export function frame(time: number, cycle = 0, stay = false): DanceFrame {
  time = Math.max(0, Math.min(duration, time));
  const section = time < 4 ? 0 : 1;
  const step = Math.min(3, Math.floor(time - section * 4));
  const t = time - section * 4 - step;
  const rhythm = rhythmAt(t);
  // The lines keep progressing through both forward and both backward steps.
  // Their rhythm changes support, not the speed of a separate sideways leg.
  const transfer = t;
  const label = section === 0
    ? `${['Approach', 'Change lines', 'Retreat', 'Settle'][rhythm.step]} · ${step + 1} / 4`
    : `${['Approach', 'Meet · small step', 'Pass / back away', 'Turn / settle'][rhythm.step]} · crossing ${step + 1} / 4`;
  const dancers = slots.map((_, id) => {
    if (section === 0) {
      const from = stay ? id : mod(id - cycle * 4 - step);
      const to = stay ? from : mod(from - 1);
      const depth = phraseTravel(t, [120, 85, 50, 85, 120]);
      const a: Point = [itemAt(slots, from)[0], Math.sign(itemAt(slots, from)[1]) * depth];
      const b: Point = [itemAt(slots, to)[0], Math.sign(itemAt(slots, to)[1]) * depth];
      const p = mix(a, b, transfer);
      // The end dancer pivots outside the chain while the other two make room.
      if (!stay && (from === 0 || from === 3)) p[0] += Math.sign(a[0]) * 24 * Math.sin(transfer * Math.PI);
      return { x: p[0], y: p[1], angle: lerpAngle(rowAngle(from), rowAngle(to), transfer), slot: transfer < 1 ? from : to, from };
    }
    const slot = stay ? id : mod(id - (cycle + 1) * 4);
    const home = itemAt(slots, slot);
    let p: Point, angle: number;
    if (slot === 1 || slot === 4) {
      // Each turns left while still facing the other, and backs out to their own
      // right: anticlockwise round the square, as read in six groups' films.
      const start = rotate(home, -step * Math.PI / 2);
      const end = rotate(home, -(step + 1) * Math.PI / 2);
      if (t < 0.25) p = mix(start, scale(start, 0.2), stepTravel(t * 4));
      else if (t < 0.5) p = rotate(scale(start, 0.2), -stepTravel((t - 0.25) * 4) * Math.PI / 2);
      else p = scale(end, phraseTravel(t, [0.2, 0.2, 0.2, 0.93, 1]));
      angle = facing(p);
    } else {
      const index = corners.indexOf(slot);
      // Both people on each vertical side first travel toward each other.
      const direction = slot === 0 || slot === 3 ? -1 : 1;
      const start = itemAt(slots, itemAt(corners, mod(index + direction * step, 4)));
      const end = itemAt(slots, itemAt(corners, mod(index + direction * (step + 1), 4)));
      const next = itemAt(slots, itemAt(corners, mod(index + direction * (step + 2), 4)));
      const v: Point = [end[0] - start[0], end[1] - start[1]];
      const length = Math.hypot(...v);
      const distance = phraseTravel(t, [0, 0.46, 0.5, 0.96, 1]);
      p = mix(start, end, distance);
      const passing = 22 * Math.sin(Math.PI * distance);
      p[0] -= v[1] / length * passing;
      p[1] += v[0] / length * passing;
      const nextHeading = step === 3 ? rowAngle(slot) : heading([next[0] - end[0], next[1] - end[1]]);
      // Corner dancers turn left toward each other as they pass left shoulders, as
      // read in four groups' films, then unwind clockwise until they face the next
      // person to cross. Net, that is a quarter-turn to the right for those going
      // clockwise round the square, three quarters for the others.
      const incoming = heading(v);
      const turn = mod(nextHeading - incoming, 360);
      const unwind = blend((t - 0.52) / 0.48);
      angle = incoming - towardEachOther * blend((t - 0.3) / 0.22) * (1 - unwind) + turn * unwind;
    }
    return { x: p[0], y: p[1], angle, slot };
  }).map((d, i) => {
    return { ...d, id: itemAt(['A', 'B', 'C', 'F', 'E', 'D'], i) };
  });
  const hands: HandReach[] = [];
  if (section === 0) {
    const pairs: [number, number][] = [[0, 1], [1, 2], [3, 4], [4, 5]];
    const before = pairs.map(([a, b]): [number, number] => [mod(a + cycle * 4 + step), mod(b + cycle * 4 + step)]);
    const after = pairs.map(([a, b]): [number, number] => [mod(a + cycle * 4 + step + 1), mod(b + cycle * 4 + step + 1)]);
    const key = ([a, b]: [number, number]) => `${Math.min(a, b)}-${Math.max(a, b)}`;
    const oldKeys = new Set(before.map(key));
    const newKeys = new Set(after.map(key));
    const envelope = (step === 0 ? blend(t / 0.12) : 1) * (step === 3 ? 1 - blend((t - 0.88) / 0.12) : 1);
    if (stay) for (const pair of pairs) hands.push({ dancers: pair, reach: envelope });
    // Keep the other two dancers connected; release before the end dancer
    // leaves, then reach toward the new neighbor as the new chain forms.
    else for (const pair of before) {
      hands.push({ dancers: pair, reach: envelope * (newKeys.has(key(pair)) ? 1 : 1 - blend((t - 0.14) / 0.11)) });
    }
    if (!stay) for (const pair of after) {
      if (!oldKeys.has(key(pair))) hands.push({ dancers: pair, reach: envelope * blend((t - 0.38) / 0.2) });
    }
  }
  return { section, label, dancers, hands, rhythm };
}
