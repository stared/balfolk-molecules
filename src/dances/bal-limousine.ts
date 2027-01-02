import { blend, countedSupport } from '../engine/rhythm.ts';
import { stepTravel } from '../engine/step-travel.ts';
import { maxPairCount } from './chapelloise.ts';
import type { Dance, Dancer, HandReach, LiveFrame, Position } from '../model.ts';

// Bal limousine, a mixer in three-time. One count here is one bar: a bourrée
// step of three footfalls, left-right-left then right-left-right.
//   1–32   the joined ring goes to the left: one step travels, the next closes
//   33–64  eight times: leaders two steps in and two out, while the follower
//          dances one step to the left and one back to the right, facing the
//          leader, then crosses in front of them to the next place
// Steps: Rafał Kwietniewski's lesson for Chata Numinosum
// (https://www.youtube.com/watch?v=Lp4xyg7d26M) and Suzanne Davoust's notes
// (Evansville Folk Dancers). Films and measurements: docs/bal-limousine.md.
//
// The crossing is built from where people have to go, not from one film's
// curve: a nearly straight way from place to place, bent just enough to pass
// clear of the leader, who has made room by dancing out. The turn belongs to
// the partner: followers turn to the leader, pass face to face, look back at
// them on arrival, and only then face the centre again.
const degrees = 180 / Math.PI;
const tau = 2 * Math.PI;
/** Followers move on one leader per crossing. With as many pairs, the usual
 * number here, everyone meets everyone and ends the cycle with their first partner. */
export const crossings = 8;
const polar = (r: number, a: number): Position => ({ x: r * Math.cos(a), y: r * Math.sin(a) });

/** Neighbours stand a metre (60 units) apart, as in the filmed rings of three
 * couples, until the floor is full. */
export const ringRadius = (pairCount: number) => Math.max(45, Math.min(140, 19.1 * pairCount));
/** How far the ring turns clockwise in its 32 counts, in radians. A step is a
 * step whatever the ring: 0.9 m in two bars, between the two filmed rings. */
export const ringTravel = (pairCount: number) => 16 * 54 / ringRadius(pairCount);

/** Turn of the ring as a share of the whole: fastest on the first beat of odd counts, slowest a bar
 * later, without stopping in between. The length is one where the swell
 * itself has added nothing, so that the ring ends exactly on its place. */
function ringTurn(count: number): number {
  const next = count > 48, start = -0.9;
  return stepTravel(count - (next ? 64 : 0) - start, 32.7, 2, 0.58, 0.425, 1) + (next ? 1 : 0);
}

/** How far the dancers have left the ring for the sway of the crossings. */
const loosened = (count: number) => blend((count - 30.4) / 2) - blend((count - 62.7) / 2) + 1 - blend((count + 64 - 62.7) / 2);

/** Leaders: one wave in four counts, inmost after count 1, outmost after 3. */
const leaderSway = (local: number) => 11 + 27 * Math.cos(tau * (local - 3.05) / 4);

/** Followers arrive on the ring and keep drifting outwards, furthest out as the
 * leaders are in. */
const outside = (count: number) => 9 + 8 * Math.cos(tau * (count - 0.9) / 4);
/** Centre to centre as they pass, 0.8 m: close, without brushing. */
const passingGap = 47;
/** Halfway through a crossing. */
const passing = 2.4;
/** Two bourrée steps from place to place, each fastest after its first footfall. */
const travel = (local: number) => stepTravel(local - 1.2, 2.4, 1, 0.05, 0.95, 0.65);

/**
 * Followers sideways, positive to their left, around their place. The first
 * step lets the last crossing run out to the left. The second goes back to the
 * right, on to the right foot, which pushes off into the next crossing.
 */
const settledLeft = 5, swing = 17;
const release = (local: number) => blend((local - 1.5) / 3.2);
/** The last of the swing runs out to the left in the next figure. */
const swungRight = (count: number, local: number) => (count > 32 ? blend((local - 0.3) / 1.4) - release(local) : 0)
  + (count >= 36 || count < 2 ? 1 - release((count < 2 ? count : local) + 4) : 0);

/** Followers' chest, in turns to the left from facing the centre: a quarter
 * towards the leader during the wind-up, then round them in the pass, until
 * they face them from the other side. They stay with the leader for about a bar
 * and turn to the centre as the next figure begins. */
const homeward = (local: number) => blend((local - 3.1) / 1.6);
const chest = (local: number) => 0.25 * blend((local - 0.3) / 1.3) + 0.44 * blend((local - 1.75) / 1.3) + 0.31 * homeward(local);
/** Eyes are on the partner from the wind-up until well after the pass. */
const attention = (local: number, from: number) => blend((local - from) / 0.8) - blend((local - 3.3) / 0.7);
/** Turn of the head that looks from one dancer to another, as far as a neck goes. */
function look(from: Position & { angle: number }, to: Position, limit: number): number {
  const bearing = Math.atan2(to.x - from.x, from.y - to.y) * degrees - from.angle;
  return Math.max(-limit, Math.min(limit, ((bearing % 360) + 540) % 360 - 180));
}

/** A follower's place relative to the leader passed, who stands at angle 0:
 * from half a space before to half a space after. */
function crossingPlace(done: number, radius: number, ring: number, spacing: number): Position {
  const half = spacing / 2;
  const straight = radius * Math.cos(half);
  // A small ring's straight way already runs well inside the leader.
  const clear = Math.max(22, Math.min(straight, ring + leaderSway(passing) - passingGap));
  return {
    x: straight + (clear - straight) * Math.sin(Math.PI * done) ** 2,
    y: radius * Math.sin(half) * (2 * done - 1),
  };
}

/** Rise and fall of the body: down on the first beat and again after the second. */
const bounce = (count: number) => 0.77 * Math.cos(2 * tau * (count - 0.31)) + 0.23 * Math.cos(tau * (count - 0.3));

/** Each bar is one step, to the left and then to the right: the body goes with it. */
const sway = 2;

/** Joined hands swing forward once a count, strongly and then more softly. */
function handSwing(count: number): number {
  const swing = count - 0.2;
  const strong = Math.abs(Math.round(swing) % 2) === 0;
  return 5 - (strong ? 26 : 15) * (0.5 + 0.5 * Math.cos(tau * swing));
}

/** Leaders who turn go out walking forward, round to the left, as the follower passes. */
const leaderTurn = (local: number) => blend((local - 0.9) / 2.3);

export function balLimousineFrame(time: number, cycle = 0, pairCount: number = crossings, leadersTurn = false): LiveFrame {
  if (!Number.isInteger(pairCount) || pairCount < 1 || pairCount > maxPairCount) throw new RangeError(`Bal limousine requires 1–${maxPairCount} pairs`);
  const count = Math.max(0, Math.min(64, time * 4));
  const spacing = tau / pairCount;
  const mod = (n: number) => ((n % pairCount) + pairCount) % pairCount;
  const turned = ringTravel(pairCount) * (cycle + ringTurn(count));
  // Three even footfalls a count; feet alternate throughout the dance.
  const weight = countedSupport(count * 3, [0, 1], 2, 0.5, -1);
  const sink = -0.6 * bounce(count);
  const bodyLean = { x: -sway * Math.cos(Math.PI * (count - 0.35)), y: 0 };

  const loose = loosened(count);
  const ring = ringRadius(pairCount);
  const figure = count <= 32 ? 0 : Math.min(crossings - 1, Math.floor((count - 32) / 4));
  const local = count <= 32 ? 0 : count - 32 - figure * 4;
  const passed = cycle * crossings + figure, done = travel(local);
  // The last partner of a cycle is still in view as the ring sets off again.
  const trailing = count >= 36 ? 1 - homeward(local + 4) : count < 2 && cycle > 0 ? 1 - homeward(count + 4) : 0;
  const spun = passed + chest(local) - 0.31 * trailing;
  const rock = (loose * settledLeft - swing * swungRight(count, local)) / ring;

  const dancers: Dancer[] = [];
  for (let identity = 0; identity < pairCount * 2; identity++) {
    const follower = identity % 2 === 1, pair = Math.floor(identity / 2);
    // Facing the centre, a dancer's left is clockwise on the floor. Followers
    // start on their leader's right and pass inside to the leader's left.
    const at = turned + spacing * (pair + (follower ? passed : 0));
    const place = follower ? crossingPlace(done, ring + loose * outside(count), ring, spacing) : { x: ring + loose * leaderSway(count), y: 0 };
    const radius = Math.hypot(place.x, place.y), around = at + Math.atan2(place.y, place.x) + (follower ? rock : 0);
    dancers.push({
      ...polar(radius, around),
      angle: around * degrees - 90 - 360 * (follower ? spun : leadersTurn ? passed + leaderTurn(local) : 0),
      weight, sink, bodyLean, slot: pair, id: String.fromCharCode(65 + identity), role: follower ? 'follower' : 'leader',
    });
  }
  if (local > 0) for (let pair = 0; pair < pairCount; pair++) {
    const follower = dancers[pair * 2 + 1]!, leader = dancers[mod(pair + passed) * 2]!;
    follower.gazeAngle = attention(local, 0.4) * look(follower, leader, 80);
    // In a turn the eyes go with the body.
    if (!leadersTurn) leader.gazeAngle = attention(local, 0.7) * look(leader, follower, 60);
  }

  // The ring is joined only while it travels; nobody holds on in the crossings.
  const reach = count < 32 ? 1 - blend((count - 31.1) / 0.5) : blend((count - 63.55) / 0.45);
  const hands: HandReach[] = [];
  if (reach > 0) for (let leader = 0; leader < pairCount; leader++) {
    const completed = (cycle + (count < 32 ? 0 : 1)) * crossings;
    const right = mod(leader - completed) * 2 + 1, left = mod(leader + 1 - completed) * 2 + 1;
    const arch = handSwing(count);
    // Listed left to right, so that a negative arch is forward for everyone.
    hands.push({ dancers: [leader * 2, right], reach, arch });
    if (left !== right) hands.push({ dancers: [left, leader * 2], reach, arch });
  }
  return { dancers, hands, weight, section: count < 32 ? 0 : 1 };
}

const link = (url: string, text: string) => `<a href="${url}" target="_blank" rel="noreferrer">${text}</a>`;
export const balLimousineDance: Dance = {
  id: 'bal-limousine', category: 'circle', title: 'Bal limousine', origin: 'Poitou, western France',
  description: 'A joined circle travels left, then leaders dance in and out while followers cross in front to the next leader.',
  duration: 16, millisecondsPerPhrase: 3200, roles: true, pairs: crossings, progression: crossings, cycleTurn: ringTravel,
  contacts: Array.from({ length: 12 }, (_, step) => step / 3),
  tempoNote: 'Bars per minute; three steps to each.',
  sections: [
    { name: 'Circle', start: 0, duration: 8, detail: 'Hands joined, to the left: one three-step travels, the next closes almost on the spot. Sixteen times.' },
    { name: 'Crossings', start: 8, duration: 8, detail: 'Leaders two three-steps in, two out. Followers dance one to the left and one back to the right, facing their leader, then two across in front of them to the next place, turning left around the leader. Eight times.' },
  ],
  phrases: [...Array<string>(8).fill('Left, close, left, close'), ...Array<string>(8).fill('Leaders in, followers rock left, right, cross')],
  guides: '',
  note: '64 bars of three · Three steps in every bar · Eight new partners each cycle.',
  sources: `${link('https://www.youtube.com/watch?v=Lp4xyg7d26M', 'Lesson: Rafał Kwietniewski, Chata Numinosum')} · ${link('https://www.evansvillefolkdancers.com/resources/Notes/B/Bal%20Limousine.pdf', 'Step notes: Suzanne Davoust')} · ${link('https://www.youtube.com/watch?v=4N2DjVPLzzE', 'Film: Les Etournias')} · Counts are bars. The timing follows dancers tracked in the film and the lesson; the way across is drawn from the size of the ring. Many dancers step in place before crossing; here followers go left and right, as in the film. The notes also have leaders turn half left as they go in, with the right arm raised; here only their heads follow the partner. The arm swing is schematic.`,
  frame: balLimousineFrame,
  options: [{ key: 'leader', label: 'Leaders turn too', ways: [{ value: 'turn', label: 'Turn' }] }],
  vary: () => ({ frame: (time, cycle, pairs) => balLimousineFrame(time, cycle, pairs, true) }),
};
