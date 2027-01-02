import type { Dance, Dancer, HandReach } from '../model.ts';
import { label } from '../utils/label.ts';
import { blend } from '../engine/rhythm.ts';

// Mme Raymond step in the contemporary double-front arrangement. Counts are
// zero-based here: the first step forward lands on 0. Body travel, turn and the
// landing behind were timed on three dancers in two films, cycle by cycle:
// Christian Pacher and Julien Wieser (https://www.youtube.com/watch?v=13UD8GVFcMg)
// and Sabine Murzeau (https://www.youtube.com/watch?v=irwosIDSCoM). All three are
// fully forward just after the step on 2, hang there while the free foot lifts,
// and are well on their way back by 4. The way back is one brisk stride, over
// soon after 5. Dancers count it one-based: 1 2 3 forward, 4 5 back, 6 7 8 in place.
// Distances and the hop compression are schematic.
/** Place between the back (0) and the front (1) of an eight-count passage. */
function depthAt(motif: number) {
  // Three steps, the last the longest. The body leaves just before the first.
  const forward = (count: number) => 0.18 * blend((count + 0.6) / 1.3)
    + 0.22 * blend((count - 0.1) / 1.2)
    + 0.25 * blend((count - 0.55) / 1.2)
    + 0.35 * blend((count - 1) / 1.6);
  // One stride back onto the left foot. The rest of the passage stays in place.
  const back = blend((motif - 2.8) / 2.7);
  return forward(motif) + forward(motif - 8) - back;
}
/** Share of the left turn completed: side-on at 4, backs turned just before 5. */
const turnAt = (motif: number) => blend((motif - 2.8) / 3.8);

function frontAt(beat: number) {
  const cycle = Math.floor(beat / 32);
  const local = beat - cycle * 32;
  const motif = local % 8;
  const depth = 80 * depthAt(motif);
  // Left, right, left, right forward; left lands behind before 4; right on 6.
  const contacts = [0.12, 0.65, 1.1, 2, 3.5, 6];
  const supports = [-1, 1, -1, 1, -1, 1];
  let weight = 1;
  for (const [i, onset] of contacts.entries()) {
    const target = supports[i]!;
    // The landing behind is a gradual transfer; the other steps are crisp.
    weight += (target - weight) * blend((motif - onset) / (i === 4 ? 0.5 : 0.18));
  }
  const turning = local >= 16;
  const completedTurns = local >= 24 ? 1 : 0;
  const angle = -360 * (cycle * 2 + completedTurns + (turning ? turnAt(motif) : 0));
  // Let go as the last step forward lands; reach again once facing the front.
  const reach = turning ? 1 - blend((motif - 2.2) / 0.6) + blend((motif - 6.4) / 1) : 1;
  // Hops on the supporting foot, on 5 and 7.
  const hop = motif > 4 ? Math.sin(Math.PI * (motif % 2) / 2) ** 4 : 0;
  return { depth, angle, weight, reach, sink: 0.18 * hop };
}

const usualLine = 5;
/** A name that a dancer keeps when the lines grow or shrink. */
const nameOf = (front: number, place: number) => label(place < usualLine ? front * usualLine + place : place * 2 + front);

/** `count` people in two equal lines. */
export function noirmoutierFrame(time: number, cycle = 0, count = usualLine * 2) {
  const line = count / 2;
  const beat = time * 4 + cycle * 32;
  const dancers: Dancer[] = [];
  const hands: HandReach[] = [];
  for (let front = 0; front < 2; front++) {
    const pose = frontAt(beat + front * 4);
    const direction = front === 0 ? 1 : -1;
    for (let i = 0; i < line; i++) {
      const slot = front * line + i;
      dancers.push({ id: nameOf(front, i), slot, front: front as 0 | 1,
        x: (i - (usualLine - 1) / 2) * 58, y: direction * (72 - pose.depth),
        angle: front * 180 + pose.angle, weight: pose.weight, sink: pose.sink });
      if (i < line - 1) hands.push({ dancers: [slot, slot + 1], reach: pose.reach });
    }
  }
  // The lines grow at one end, and the view follows.
  const middle = { x: (line - usualLine) / 2 * 58, y: 0 };
  return { dancers, hands, weight: dancers[0]!.weight!, section: Math.floor((beat % 32) / 8), middle, centres: [middle] };
}

export const noirmoutierDance: Dance = {
  id: 'branle-de-noirmoutier', title: 'Branle de Noirmoutier', category: 'chain',
  aliases: ['Branle de l’Épine'],
  origin: 'Île de Noirmoutier, Vendée, France',
  materials: [
    { name: 'Ciac Boum recording', url: 'https://soundcloud.com/pierre-bordes-910807711/suite-a-manoue-bransles-de' },
  ],
  description: 'Two facing lines advance and retreat in turn, then release hands for individual left turns.',
  duration: 8, millisecondsPerPhrase: 2500,
  // One more in each line, so that everyone still has somebody opposite.
  group: { unit: 'dancer', usual: usualLine * 2, min: 4, max: 14, step: 2 },
  sections: [
    { name: 'Straight', start: 0, duration: 2, detail: 'Three steps forward, back, then in place.' },
    { name: 'Straight', start: 2, duration: 2, detail: 'Three steps forward, back, then in place.' },
    { name: 'Turning', start: 4, duration: 2, detail: 'Forward, then a full left turn while going back, ending in place.' },
    { name: 'Turning', start: 6, duration: 2, detail: 'Forward, then a full left turn while going back, ending in place.' },
  ],
  // Nominal counts of the teal front; the animation delays the first three slightly.
  phraseContacts: Array.from({length: 8}, (_, phrase) => phrase % 2 ? [2] : [0, 0.5, 1, 2, 3.5]),
  phrases: ['Advance', 'Retreat', 'Advance', 'Retreat', 'Advance', 'Left turn', 'Advance', 'Left turn'],
  structure: {
    phrase: { kind: 'sequence', name: 'Cycle', parts: [
      { kind: 'repeat', times: 2, phrase: { kind: 'sequence', name: 'Straight', parts: [
        { kind: 'action', name: 'Forward', beats: 3 }, { kind: 'action', name: 'Back', beats: 2 },
        { kind: 'action', name: 'In place', beats: 3 },
      ] } },
      { kind: 'repeat', times: 2, phrase: { kind: 'sequence', name: 'Turning', parts: [
        { kind: 'action', name: 'Forward', beats: 3 }, { kind: 'action', name: 'Turn', beats: 5 },
      ] } },
    ] },
    note: 'Lower line shown; upper line is 4 beats ahead.',
  },
  guides: '',
  note: 'Branle de Noirmoutier · Mme Raymond variant',
  sources: '<a href="https://lannig.e-monsite.com/pages/pays-nantais/retz/branle-de-noirmoutiers.html" target="_blank" rel="noreferrer">Steps (Lannig)</a> · <a href="https://www.youtube.com/watch?v=13UD8GVFcMg" target="_blank" rel="noreferrer">Film: Christian Pacher and Julien Wieser</a> · <a href="https://www.youtube.com/watch?v=irwosIDSCoM" target="_blank" rel="noreferrer">Film: Sabine Murzeau</a> · When the body changes direction and turns follows the films. Distances are schematic.',
  frame: noirmoutierFrame,
};
