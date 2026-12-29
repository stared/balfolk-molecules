import { blend, countedSupport } from '../engine/rhythm.ts';
import { stepTravel } from '../engine/step-travel.ts';
import { defaultPairCount, maxPairCount } from './chapelloise.ts';
import type { Dance, Dancer, HandReach, LiveFrame, Position } from '../model.ts';

// Bal limousine, a mixer in three-time. One count here is one bar: a bourrée
// step of three footfalls, left-right-left then right-left-right.
//   1–32   the joined ring goes to the left: one step travels, the next closes
//   33–64  eight times: leaders two steps in and two out, while the follower
//          waits two steps, then turns left across in front to the next place
// Steps: Rafał Kwietniewski's lesson for Chata Numinosum
// (https://www.youtube.com/watch?v=Lp4xyg7d26M) and Suzanne Davoust's notes
// (Evansville Folk Dancers). Movement was measured in that lesson and in
// Les Etournias (https://www.youtube.com/watch?v=4N2DjVPLzzE); see
// docs/bal-limousine.md.
//
// The curves below follow dancers tracked frame by frame in both films, on a
// floor plan recovered from their feet. Nobody stops between figures: the ring
// swells and coasts, leaders sway in and out in one wave, and followers settle
// while the next wave has already begun.
const degrees = 180 / Math.PI;
const tau = 2 * Math.PI;
/** Followers move on one leader per crossing. */
export const crossings = 8;
/** How far the ring turns clockwise in its 32 counts, in radians. */
export const ringTravel = 11 / 6 * Math.PI;
const polar = (r: number, a: number): Position => ({ x: r * Math.cos(a), y: r * Math.sin(a) });

/** Neighbours keep about an arm's length, so a small group makes a small ring. */
export const ringRadius = (pairCount: number) => Math.max(84, Math.min(140, 21 * pairCount));

/** Turn of the ring: fastest on the first beat of odd counts, slowest a bar
 * later, without stopping in between. The length is one where the swell
 * itself has added nothing, so that the ring ends exactly on its place. */
function ringTurn(count: number): number {
  const next = count > 48, start = -0.9;
  return ringTravel * (stepTravel(count - (next ? 64 : 0) - start, 32.7, 2, 0.58, 0.425, 1) + (next ? 1 : 0));
}

/** How far the dancers have left the ring for the sway of the crossings. */
const loosened = (count: number) => blend((count - 30.4) / 2) - blend((count - 62.7) / 2) + 1 - blend((count + 64 - 62.7) / 2);

/** Leaders: one wave in four counts, inmost after count 1, outmost after 3. */
const leaderSway = (local: number) => 11 + 27 * Math.cos(tau * (local - 3.05) / 4);

/** Followers wait a little outside, dip inside and drift back out. Two waves,
 * of four and two counts, fitted to the tracked dancers. */
function followerSway(local: number): number {
  const phase = tau * local / 4;
  return 2.4 + 6.1 * Math.cos(phase) + 20.7 * Math.sin(phase) - 1.6 * Math.cos(2 * phase) - 4.9 * Math.sin(2 * phase);
}
/** Their way to the next place: a quick start, then a long settling. */
function travel(local: number): number {
  const u = Math.max(0, Math.min(1, (local - 1.55) / 3.1)) ** 0.8;
  return u ** 3 * (10 - 15 * u + 6 * u * u);
}
/** The turn leads the travel and is still unwinding on arrival. */
const spin = (local: number) => blend((local - 1.4) / 2.9);

/** Crossings done by `count`. The last one of the previous cycle is still
 * settling as the ring sets off. */
function crossed(count: number, progress: (local: number) => number): number {
  let done = progress(count + 4) - 1;
  for (let figure = 0; figure < crossings; figure++) done += progress(count - 32 - figure * 4);
  return done;
}

/** Rise and fall of the body: down on the first beat and again after the second. */
const bounce = (count: number) => 0.77 * Math.cos(2 * tau * (count - 0.31)) + 0.23 * Math.cos(tau * (count - 0.3));

/** Joined hands swing forward once a count, strongly and then more softly. */
function handSwing(count: number): number {
  const swing = count - 0.2;
  const strong = Math.abs(Math.round(swing) % 2) === 0;
  return 5 - (strong ? 26 : 15) * (0.5 + 0.5 * Math.cos(tau * swing));
}

export function balLimousineFrame(time: number, cycle = 0, pairCount = defaultPairCount): LiveFrame {
  if (!Number.isInteger(pairCount) || pairCount < 1 || pairCount > maxPairCount) throw new RangeError(`Bal limousine requires 1–${maxPairCount} pairs`);
  const count = Math.max(0, Math.min(64, time * 4));
  const spacing = tau / pairCount;
  const mod = (n: number) => ((n % pairCount) + pairCount) % pairCount;
  const turned = cycle * ringTravel + ringTurn(count);
  // Three even footfalls a count; feet alternate throughout the dance.
  const weight = countedSupport(count * 3, [0, 1], 2, 0.5, -1);
  const sink = -0.45 * bounce(count);

  const loose = loosened(count);
  const ring = ringRadius(pairCount);
  const passed = cycle * crossings + crossed(count, travel);
  const spun = cycle * crossings + crossed(count, spin);

  const dancers: Dancer[] = [];
  for (let identity = 0; identity < pairCount * 2; identity++) {
    const follower = identity % 2 === 1, pair = Math.floor(identity / 2);
    // Facing the centre, a dancer's left is clockwise on the floor. Followers
    // start on their leader's right and pass inside to the leader's left.
    const around = turned + spacing * (pair + (follower ? passed - 0.5 : 0));
    const radius = ring + loose * (follower ? followerSway(count) : leaderSway(count));
    dancers.push({
      ...polar(radius, around),
      angle: around * degrees - 90 - (follower ? 360 * spun : 0),
      weight, sink, slot: pair, id: String.fromCharCode(65 + identity), role: follower ? 'follower' : 'leader',
    });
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
  duration: 16, millisecondsPerPhrase: 3200, roles: true, progression: crossings, cycleTurn: ringTravel,
  contacts: Array.from({ length: 12 }, (_, step) => step / 3),
  tempoNote: 'Bars per minute; three steps to each.',
  sections: [
    { name: 'Circle', start: 0, duration: 8, detail: 'Hands joined, to the left: one three-step travels, the next closes almost on the spot. Sixteen times.' },
    { name: 'Crossings', start: 8, duration: 8, detail: 'Leaders two three-steps in, two out. Followers wait for two, then turn left across in front to the next leader. Eight times.' },
  ],
  phrases: [...Array<string>(8).fill('Left, close, left, close'), ...Array<string>(8).fill('Leaders in, followers cross')],
  guides: '',
  note: '64 bars of three · Three steps in every bar · Eight new partners each cycle.',
  sources: `${link('https://www.youtube.com/watch?v=Lp4xyg7d26M', 'Lesson: Rafał Kwietniewski, Chata Numinosum')} · ${link('https://www.evansvillefolkdancers.com/resources/Notes/B/Bal%20Limousine.pdf', 'Step notes: Suzanne Davoust')} · ${link('https://www.youtube.com/watch?v=4N2DjVPLzzE', 'Film: Les Etournias')} · Counts are bars. The paths and their timing follow dancers tracked in the film and the lesson. The notes also have leaders turn half left as they go in, with the right arm raised; here they keep facing the centre, as most do in the film and the lesson. The arm swing is schematic.`,
  frame: balLimousineFrame,
};
