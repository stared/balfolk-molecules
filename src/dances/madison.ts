import { blend, countedSupport } from '../engine/rhythm.ts';
import { stepTravel } from '../engine/step-travel.ts';
import type { Dance, Dancer, LiveFrame } from '../model.ts';
import { label } from '../utils/label.ts';

// Madison, the bal folk version: a line dance, everyone alone and facing the
// same wall. Sixteen counts, then the same again facing the wall that was on
// the right, so four times through bring the floor round to where it began.
// Steps and starting feet were read from Balfolk Utrecht's instruction film,
// taught by Rian de Jong (https://www.youtube.com/watch?v=ZphsCqujYWQ): its
// English subtitles and the slow demonstration frame by frame.
//   1–4    to the right: right, left, right, swing the free leg across
//   5–8    to the left: left, right, left, swing
//   9–12   backwards: right, left, right, lift
//   13–16  forwards: left, tap right; step right winding up, switch and turn
// Which wall comes next is measured in the film: tracking her shirt and shoes
// through the first full-speed cycle, she faces the camera's left straight
// after count 16 and her next steps to the right carry her away from the
// camera. Utrecht teaches a quarter turn right. The optional big turn
// reaches the same wall via a rightward wind-up and a net 270° left turn.
// Distances, swing amplitudes and within-count timing are illustrative.
const spacing = 64;
const usualCount = 12;
/** Rows of four fill up from the front; past twelve a fifth column, then a fourth row. */
function spot(index: number) {
  if (index < 12) return { row: Math.floor(index / 4), column: index % 4 };
  return index < 15 ? { row: index - 12, column: 4 } : { row: 3, column: index - 15 };
}
/** The turn on the switch, in degrees to the left. */
export const madisonTurn = 270;
/** The body winds this far to the right on count 15, before the turn. */
export const madisonWindUp = 60;
/** How far the hips follow the free leg as it swings across on a lift. */
const legSwing = 30;
/** How far three steps carry a dancer. */
const reach = 30;
/** Every weight change in the sixteen counts: the feet alternate throughout,
 * and count 4, 8, 12 (a lift) and 14 (a tap) take no weight. */
const supports = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 14, 15] as const;
export const madisonContacts = [[0, 1, 2], [0, 1, 2], [0, 1, 2], [0, 2, 3]] as const;
/** A short pulse just after a count: the lifted foot, or the tap. */
const pulse = (sinceCount: number, length = 0.6) =>
  sinceCount < 0 || sinceCount > length ? 0 : Math.sin(Math.PI * sinceCount / length) ** 2;

export function madisonFrame(time: number, cycle = 0, people = usualCount): LiveFrame {
  return pose(time, cycle, false, people);
}

export function madisonBigTurnFrame(time: number, cycle = 0, people = usualCount): LiveFrame {
  return pose(time, cycle, true, people);
}

function pose(time: number, cycle: number, bigTurn: boolean, people: number): LiveFrame {
  const count = Math.max(0, Math.min(16, time * 4));
  // To the dancer's own right, then back; behind, then back.
  const side = count < 4 ? reach * stepTravel(count, 3, 1, 0.45, 0) : reach * (1 - stepTravel(count - 4, 3, 1, 0.45, 0));
  const back = count < 8 ? 0 : count < 12 ? reach * stepTravel(count - 8, 3, 1, 0.45, 0)
    // Two steps forward, on 13 and 15, arrive before the switch.
    : reach * (1 - stepTravel(count - 12, 3, 2, 0.3, 0));
  // The short turn spans the step and switch. Only the big turn winds up.
  const heading = (bigTurn ? -madisonTurn : 90) * cycle;
  const windUp = bigTurn ? blend(count - 14) : 0;
  const turning = bigTurn ? blend(count - 15) : blend((count - 14.4) / 1.2);
  const angle = heading + madisonWindUp * windUp + (bigTurn ? -madisonTurn - madisonWindUp : 90) * turning;
  // Steps keep the directions the cycle began with, whatever the body does.
  const radians = heading * Math.PI / 180;
  const right = { x: Math.cos(radians), y: Math.sin(radians) }, forward = { x: Math.sin(radians), y: -Math.cos(radians) };
  const weight = countedSupport(count, supports, 16, 0.22, 1);
  const lift = pulse(count - 3) + pulse(count - 7) + pulse(count - 11);
  // The free leg swings across in front on the lifts that end the side
  // steps, left leg to the right and then right leg to the left, preparing
  // the change of direction; the hips follow it. They also lead the wind-up
  // and trail the body through the turn.
  const hipAngle = legSwing * (pulse(count - 2.8, 1.3) - pulse(count - 6.8, 1.3))
    + 25 * (windUp - turning) * (1 - turning);
  // The body leans into the wind-up and comes upright as it unwinds.
  const bodyLean = { x: 3 * windUp * (1 - turning), y: 0 };
  const dancers: Dancer[] = [];
  const spots = Array.from({ length: people }, (_, i) => spot(i));
  const rows = 1 + Math.max(...spots.map(({ row }) => row)), columns = 1 + Math.max(...spots.map(({ column }) => column));
  for (const [identity, { row, column }] of spots.entries()) {
    const home = { x: (column - (columns - 1) / 2) * spacing, y: (row - (rows - 1) / 2) * spacing };
    dancers.push({
      x: home.x + right.x * side - forward.x * back, y: home.y + right.y * side - forward.y * back,
      angle, weight, hipAngle, bodyLean, sink: -0.4 * lift, stampRight: pulse(count - 13, 0.5),
      slot: identity, id: label(identity),
    });
  }
  return { dancers, hands: [], weight: 0, section: count < 8 ? 0 : count < 12 ? 1 : 2 };
}

export const madisonDance: Dance = {
  id: 'madison', category: 'solo', title: 'Madison', origin: 'United States; bal folk version',
  description: 'Danced alone in lines: side to side, back, forward, then turn to face the wall on the right.',
  group: { unit: 'dancer', usual: usualCount, min: 1, max: 20 },
  duration: 4, millisecondsPerPhrase: 2000, phraseContacts: madisonContacts,
  sections: [
    { name: 'Sides', start: 0, duration: 2, detail: 'Three steps to the right and swing the free leg across; three steps to the left and swing.' },
    { name: 'Back', start: 2, duration: 1, detail: 'Three steps back and lift the free foot.' },
    { name: 'Forward and turn', start: 3, duration: 1, detail: 'Step forward on the left, tap right, step right and switch feet to face the next wall.' },
  ],
  phrases: ['Right, left, right, swing', 'Left, right, left, swing', 'Back: right, left, right, lift', 'Forward left, tap right, step right, turn'],
  guides: '',
  viewBox: '-200 -160 400 320',
  note: '16 counts · Four counts per phrase · Faces a new wall each time. Foot-dot pulse = tap without weight.',
  sources: '<a href="https://www.youtube.com/watch?v=ZphsCqujYWQ" target="_blank" rel="noreferrer">Instruction: Rian de Jong, Balfolk Utrecht</a> · The film teaches a quarter turn right. Big turn adds a rightward wind-up and turns three quarters left overall. Everyone dances alone, without holds. Step length and the spacing of the lines are schematic; the lifted foot and the crossing of the second side step cannot be shown from above, and the swing of the free leg appears only as a turn of the hips.',
  frame: madisonFrame,
};
