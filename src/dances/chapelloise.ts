import { blend } from '../engine/rhythm.ts';
import { stepTravel } from '../engine/step-travel.ts';
import { itemAt } from '../utils/indexed.ts';
import type { Dancer, HandReach } from '../model.ts';

// Count structure: Olivier Pécheux, Chapelloise (2010), detailed sheet.
// Positions are schematic body centers, not measured foot placements.
export const defaultPairCount = 5;
export const minPairCount = 1;
export const maxPairCount = 12;
const inner = 108;
const outer = 162;
const polar = (radius: number, angle: number) => ({ x: radius * Math.cos(angle), y: radius * Math.sin(angle) });
type Mark = readonly [count: number, value: number];

// Interpolate counted positions with continuous velocity. A repeated value is
// a settling interval; it is not filled with an arbitrary oscillation.
function score(count: number, marks: readonly Mark[]): number {
  const first = itemAt(marks, 0);
  const last = itemAt(marks, marks.length - 1);
  if (count <= first[0]) return first[1];
  if (count >= last[0]) return last[1];
  const index = marks.findIndex((mark, i) => i < marks.length - 1 && count >= mark[0] && count < itemAt(marks, i + 1)[0]);
  const a = itemAt(marks, index), b = itemAt(marks, index + 1);
  const slope = (i: number) => {
    if (i === 0 || i === marks.length - 1) return 0;
    const previous = itemAt(marks, i - 1), current = itemAt(marks, i), next = itemAt(marks, i + 1);
    const left = (current[1] - previous[1]) / (current[0] - previous[0]);
    const right = (next[1] - current[1]) / (next[0] - current[0]);
    return left * right <= 0 ? 0 : 2 * left * right / (left + right);
  };
  const duration = b[0] - a[0], u = (count - a[0]) / duration;
  return (2*u**3-3*u**2+1)*a[1] + (u**3-2*u**2+u)*duration*slope(index)
    + (-2*u**3+3*u**2)*b[1] + (u**3-u**2)*duration*slope(index+1);
}

// Walking carries momentum over the supporting leg. A softer drive than the
// shared default keeps each step readable without a surge on every count.
const walk = (count: number) => 8 * stepTravel(count, 8, 1, 0.3);
function support(count: number, contacts: readonly number[], first: number, previous: number): number {
  let index = contacts.length - 1;
  while (index > 0 && itemAt(contacts, index) > count) index--;
  const target = first * (index % 2 === 0 ? 1 : -1);
  const from = index === 0 ? previous : -target;
  const onset = itemAt(contacts,index);
  const interval = index+1 < contacts.length ? itemAt(contacts,index+1)-onset : 1;
  // Walking and half-count polka transfers have different available time.
  // Keep a brief supported finish, without snapping across then hovering.
  return from + (target-from) * blend((count-onset)/(0.7*interval));
}
const polkaContacts = [0, 0.5, 1, 2, 2.5, 3];
const exchangeContacts = [0, 1, 2];
const exchangeStops: readonly Mark[] = [[0,0],[1,0.34],[2,0.72],[3,1],[4,1]];

// Each part that differs between groups can be chosen on its own; docs/variations.md
// lists the films. Going back to the leader behind, followers always turn under the
// arm. Going on to the leader in front they pass under the arm without a spin, run
// with the arms low, or let go and turn.
export type PartnerChange = 'back' | 'arm' | 'run' | 'turn';
export interface ChapelloiseWays { change?: PartnerChange; /** Swap sides under a raised arm. */ arch?: boolean; /** Both feet together in and out, instead of side steps. */ jump?: boolean }
/** After a swap under the raised arm the follower stands turned to the leader, in degrees from the line of dance. */
const turnedToPartner = 75;
/** Degrees the follower faces clockwise of the line of dance on the way to the next
 * leader. Without a spin the body opens outward, to where it goes, then looks ahead. */
const changeTurns = (change: PartnerChange, from: number): readonly Mark[] => ({
  back: [[0,from],[1,Math.max(90,from+45)],[2,270],[3,360],[4,360]],
  arm: [[0,from],[1,60],[2,22],[3,0],[4,0]],
  run: [[0,from],[1,45],[2,14],[3,0],[4,0]],
  turn: [[0,from],[1,Math.max(125,from+60)],[2,290],[3,360],[4,360]],
} satisfies Record<PartnerChange, readonly Mark[]>)[change];
/** The joined hand rises for a passage, in counts of its phrase. */
const raised: readonly Mark[] = [[0,0],[0.5,28],[1.4,28],[2.2,0],[4,0]];
const jumps = [16, 18, 24, 26];
/** Followers who go on run into the next walk without stopping: how far ahead of the walk, in radians for each count of speed. */
const runIn = (count: number) => count < 0.8 ? count * (1 - count / 0.8) ** 2 : 0;
/** How much of the way to each other the follower runs: with two pairs, half the circle is too far. */
const run = (spacing: number) => spacing > 2.5 ? 0.5 : 1;
/** Radians the leaders move in one cycle when followers go on to the next leader. */
export const onwardTurn = (pairs: number): number => 2 * Math.PI / pairs * (1 - run(2 * Math.PI / pairs));

export function chapelloiseFrame(time: number, cycle = 0, pairCount = defaultPairCount, { change: way = 'back', arch = false, jump = false }: ChapelloiseWays = {}) {
  const onward = way !== 'back';
  if (!Number.isInteger(pairCount) || pairCount < minPairCount || pairCount > maxPairCount) {
    throw new RangeError(`Chapelloise requires ${minPairCount}–${maxPairCount} pairs`);
  }
  const coupleCount = pairCount;
  const spacing = Math.PI * 2 / coupleCount;
  const progression = onward ? -1 : 1;
  const mod = (n: number) => ((n % coupleCount) + coupleCount) % coupleCount;
  const crossingWidth = Math.min(1, spacing / 0.64);
  const count = Math.max(0, Math.min(32, time * 4));
  const dancers: Dancer[] = [];
  const hands: HandReach[] = [];
  const promenade = count < 8 ? -0.2 * walk(count) : count < 16 ? -0.2 * (8-walk(count-8)) : 0;
  const halfTurn = blend(count-3)-blend(count-11);
  const phrase = Math.min(7, Math.floor(count/4));
  const local = count - phrase*4;
  // Monika Lipska's feedback: prepare before ONE and THREE so the spring's
  // strongest motion meets the beat. Absolute counts let preparation cross
  // the phrase boundary continuously; the second spring reverses sides.
  const spring = (start: number) => blend(count - start + 0.5) - blend(count - start - 1.5);
  // Two feet leave and land together, landing on the count; then a hold.
  const held = arch ? turnedToPartner : 0;
  const jumped = (start: number) => blend((count - start + 0.5) / 0.55) - blend((count - start - 1.5) / 0.55);
  const approach = 10 * (jump ? jumped(16) - jumped(24) : spring(16) - spring(24));
  const elevation = jump ? jumps.reduce((height, landing) => height + (count > landing - 0.5 && count < landing ? 0.55 * Math.sin(2 * Math.PI * (landing - count)) ** 2 : 0), 0) : 0;
  const bothFeet = jump ? [16, 24].reduce((share, start) => share + blend((count - start + 0.6) / 0.3) * (1 - blend((count - start - 3.7) / 0.5)), 0) : 0;
  const exchange = count < 20 ? 0 : count < 24 ? score(count-20,exchangeStops) : 1;
  const change = count < 28 ? 0 : score(count-28,exchangeStops);

  const arriving = onward ? Math.min(0.16, spacing/4) : 0, u = Math.max(0, count-31);

  let leaderWeight: number;
  if(count < 16) leaderWeight = support(count, Array.from({length:16},(_,i)=>i), -1, -1);
  else if(phrase === 4) leaderWeight = support(local,polkaContacts,1,1);
  else if(phrase === 5) leaderWeight = support(local,exchangeContacts,1,-1);
  else if(phrase === 6) leaderWeight = support(local,polkaContacts,-1,1);
  else leaderWeight = support(local,exchangeContacts,-1,1);
  leaderWeight *= 1 - bothFeet;

  // Small top-view contraction during double support, not an added hop.
  // It naturally vanishes when a transfer finishes and during held counts.
  const sink = 0.18 * (1-leaderWeight**2);

  for(let identity=0;identity<coupleCount*2;identity++) {
    const follower = identity%2 === 1;
    const pair = follower ? mod(Math.floor(identity/2)+progression*cycle) : Math.floor(identity/2);
    // Both partners contribute to progression: leaders move toward the pair in
    // front, followers toward the pair behind. The division of distance is schematic.
    const base = pair*spacing+cycle*(onward ? onwardTurn(coupleCount) : -spacing/2);
    let angle = base+promenade-(follower&&cycle>0?arriving*runIn(count):0);
    let radius = follower ? outer : inner;
    let facing = angle*180/Math.PI+(follower ? -180 : 180)*halfTurn;
    if(count >= 16) {
      radius = follower ? outer-(outer-inner)*exchange : inner+(outer-inner)*exchange;
      if(phrase === 5 && follower) {
        // The follower crosses in front while the leader moves sideways.
        angle += crossingWidth * score(local,arch?[[0,0],[1,-0.2],[2,-0.25],[3,0],[4,0]]:[[0,0],[1,-0.32],[2,-0.24],[3,0],[4,0]]);
        facing = angle*180/Math.PI+score(local,arch?[[0,0],[1,12],[2,58],[3,held],[4,held]]:[[0,0],[1,-90],[2,-270],[3,-360],[4,-360]]);
      } else if(count >= 28 && onward) {
        // Out in front of the leader first, then a run along the circle.
        const out = follower ? score(local,[[0,0],[1,0.55],[2,1],[4,1]]) : score(local,[[0,0],[1,0.12],[2,0.7],[3,1],[4,1]]);
        const early = Math.max(0.25*spacing,0.27)/spacing;
        radius = follower ? inner+(outer-inner)*out : outer-(outer-inner)*out;
        angle += follower ? -spacing*run(spacing)*score(local,[[0,0],[1,early],[2,Math.max(0.5,early+0.1)],[3,Math.max(0.77,early+0.2)],[4,1]])-arriving*(u**3-u**2) : onwardTurn(coupleCount)*change;
        facing = angle*180/Math.PI+(follower ? score(local,changeTurns(way,held)) : 0);
      } else if(count >= 28) {
        radius = follower ? inner+(outer-inner)*change : outer-(outer-inner)*change;
        angle += (follower ? 1 : -1)*spacing/2*change;
        facing = angle*180/Math.PI+(follower ? score(local,changeTurns('back',held)) : 0);
      } else {
        // Lateral polka steps do not turn the body to face the partner.
        facing = angle*180/Math.PI+(phrase===6&&follower?held:0);
      }
    }
    radius += (follower ? -1 : 1) * approach;
    dancers.push({ ...polar(radius,angle), angle:facing, slot:pair, id:String.fromCharCode(65+identity), role:follower?'follower':'leader', weight:follower?-leaderWeight:leaderWeight, sink, ...jump && { elevation } });
  }
  for(let follower=0;follower<coupleCount;follower++) {
    const current=mod(follower+progression*cycle), next=mod(current+progression), id=follower*2+1;
    const local=count-28;
    // Without a raised arm the hand lets go as the follower sets off.
    const low = way === 'run' || way === 'turn', letGo = low ? blend((local-0.4)/0.6) : onward ? blend((local-1)/0.5) : blend((local-1.2)/0.6);
    // The joined hand changes at each half turn, with a moment of both.
    const both = [3,11].reduce((sum,at) => sum + blend((count-at+0.3)/0.5)*(1-blend((count-at-0.5)/0.6)), 0);
    hands.push({ dancers:[current*2,id], ...both>0&&{secondHand:both}, reach:count<28?1:1-letGo, arch:count>=28?(low?0:score(local,onward?raised:[[0,0],[0.5,28],[1.4,28],[2,0],[4,0]])):arch&&phrase===5?score(count-20,raised):0 });
    if(count>=28) hands.push({ dancers:[next*2,id], reach:onward?blend((local-3)/0.8):blend(local-2) });
  }
  return { dancers,hands,weight:0,section:count<16?0:1 };
}
