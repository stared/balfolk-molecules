import { blend } from './rhythm.ts';
import { itemAt } from '../utils/indexed.ts';
import type { Dancer, GroupSize, HandReach, LiveFrame, Position } from '../model.ts';

type Choreography = (time: number, cycle: number, count: number) => LiveFrame;
/** A group of one size, or one still changing into another. */
interface Group { count: number; rotation: number; change?: { from: Group; elapsed: number; duration: number } }

/** For the usual floor; a larger one takes longer to cross. */
const changeDuration = 5500;
/** Just out of sight, from the middle of the floor. */
const outside = 460;
const turn = (a: number, b: number, u: number) => a + (((b - a) % 360 + 540) % 360 - 180) * u;
const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/** A group without couples that people join and leave while it dances on. The
 * choreography keeps a dancer's id whatever the size of the group. */
export class GroupLive {
  private group: Group;
  private readonly size: GroupSize;
  private readonly choreography: Choreography;
  constructor(size: GroupSize, choreography: Choreography, count = size.usual) {
    this.size = size;
    this.choreography = choreography;
    this.group = { count: this.allowed(count) ? count : size.usual, rotation: 0 };
  }
  private allowed(count: number): boolean {
    return Number.isInteger(count) && count >= this.size.min && count <= this.size.max && (count - this.size.min) % (this.size.step ?? 1) === 0;
  }
  get count(): number { return this.group.count; }
  get moving(): boolean { return this.group.change !== undefined; }
  get canAdd(): boolean { return this.allowed(this.count + (this.size.step ?? 1)); }
  get canRemove(): boolean { return this.allowed(this.count - (this.size.step ?? 1)); }

  change(action: 'add' | 'remove', cycle: number, time = 0): boolean {
    const count = this.count + (action === 'add' ? 1 : -1) * (this.size.step ?? 1);
    if (!this.allowed(count)) return false;
    const from = this.group;
    const next: Group = { count, rotation: 0 };
    if (this.size.round) {
      // A circle has no fixed compass direction: turn the new one to where
      // the people already are, so that everyone walks as little as possible.
      const people = new Map(this.evaluate({ count: from.count, rotation: from.rotation }, time, cycle).dancers.map(d => [d.id, d]));
      let dot = 0, cross = 0;
      for (const target of this.evaluate(next, time, cycle).dancers) {
        const person = people.get(target.id);
        if (!person) continue;
        dot += target.x * person.x + target.y * person.y;
        cross += target.x * person.y - target.y * person.x;
      }
      next.rotation = Math.atan2(cross, dot);
    }
    const view = Math.max(1, this.evaluate(next, time, cycle).view ?? 1);
    this.group = { ...next, change: { from, elapsed: 0, duration: changeDuration * view } };
    return true;
  }
  advance(milliseconds: number): void {
    for (let group = this.group; group.change; group = group.change.from) group.change.elapsed += Math.max(0, milliseconds);
    // Earlier changes last until the latest is over: someone on the way out may
    // have been called back, and must not vanish in between.
    if (this.group.change && this.group.change.elapsed >= this.group.change.duration) delete this.group.change;
  }
  /** Settle at once, back in the opening position. */
  restart(count = this.count): void {
    this.group = { count: this.allowed(count) ? count : this.count, rotation: 0 };
  }
  frame(time: number, cycle: number): LiveFrame { return this.evaluate(this.group, time, cycle); }

  private evaluate({ count, rotation, change }: Group, time: number, cycle: number): LiveFrame {
    const state = this.choreography(time, cycle, count);
    const cos = Math.cos(rotation), sin = Math.sin(rotation);
    const to: LiveFrame = !rotation ? state : { ...state, dancers: state.dancers.map(d => ({
      ...d, x: d.x * cos - d.y * sin, y: d.x * sin + d.y * cos, angle: d.angle + rotation * 180 / Math.PI,
    })) };
    return change ? join(this.evaluate(change.from, time, cycle), to, change.elapsed, change.duration) : to;
  }
}

/** The people who come or go together walk along one line, away from the middle. */
function wayOut(group: readonly Dancer[], view: number): Position {
  const x = group.reduce((sum, d) => sum + d.x, 0), y = group.reduce((sum, d) => sum + d.y, 0);
  const away = Math.hypot(x, y), walk = Math.max(0, outside * view - away / Math.max(1, group.length));
  return away > 1 ? { x: x / away * walk, y: y / away * walk } : { x: walk, y: 0 };
}

function join(from: LiveFrame, to: LiveFrame, elapsed: number, duration: number): LiveFrame {
  const share = Math.min(1, elapsed / duration), u = blend(share);
  const old = new Map(from.dancers.map(d => [d.id, d])), next = new Map(to.dancers.map(d => [d.id, d]));
  const view = Math.max(1, from.view ?? 1, to.view ?? 1);
  const arriving = to.dancers.filter(d => !old.has(d.id)), leaving = from.dancers.filter(d => !next.has(d.id));
  const wayIn = wayOut(arriving, view), away = wayOut(leaving, view);
  const moved = <T extends Position>(place: T, by: Position): T => ({ ...place, x: place.x + by.x, y: place.y + by.y });
  const entrances = new Map(arriving.map(d => [d.id, moved(d, wayIn)]));
  const exits = new Map(leaving.map(d => [d.id, moved(d, away)]));
  const step = elapsed / 500, foot = Math.floor(step) % 2 ? 1 : -1;
  const walking = -foot + 2 * foot * blend((step % 1) / 0.3);
  const dancers = [...new Set([...old.keys(), ...next.keys()])].map((id): Dancer => {
    const a = old.get(id), b = next.get(id);
    // Everyone who stays keeps dancing and makes room.
    if (a && b) return { ...b, x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), angle: turn(a.angle, b.angle, u) };
    const start = a ?? entrances.get(id)!, end = b ?? exits.get(id)!;
    const heading = Math.atan2(end.x - start.x, start.y - end.y) * 180 / Math.PI;
    const dances = b ? blend((share - 0.7) / 0.3) : 1 - blend(share * 5);
    return { ...end, x: mix(start.x, end.x, u), y: mix(start.y, end.y, u),
      angle: turn(heading, (b ?? start).angle, dances), weight: mix(walking, end.weight ?? 0, dances) };
  });
  const places = new Map(dancers.map((d, i) => [d.id, i]));
  const named = (state: LiveFrame) => new Map(state.hands.map(hand => {
    const ids = hand.dancers.map(i => itemAt(state.dancers, i).id);
    return [[...ids].sort().join('-'), { ...hand, dancers: ids.map(id => places.get(id)!) as [number, number] }];
  }));
  const held = named(from), wanted = named(to);
  const hands: HandReach[] = [];
  for (const [key, hand] of held) {
    const stays = wanted.get(key);
    hands.push(stays ? { ...stays, reach: mix(hand.reach, stays.reach, u) } : { ...hand, reach: hand.reach * (1 - blend(share / 0.2)) });
  }
  for (const [key, hand] of wanted) if (!held.has(key)) hands.push({ ...hand, reach: hand.reach * blend((share - 0.75) / 0.25) });
  const state: LiveFrame = { ...to, dancers, hands };
  if (from.ring !== undefined && to.ring !== undefined) state.ring = mix(from.ring, to.ring, u);
  if (from.view !== undefined || to.view !== undefined) state.view = mix(from.view ?? 1, to.view ?? 1, u);
  if (from.centres || to.centres) {
    // The floor marks of a set come and go with its dancers.
    const middle = [{ x: 0, y: 0 }], a = from.centres ?? middle, b = to.centres ?? middle;
    state.centres = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => {
      const start = a[i] ?? moved(b[i]!, wayIn), end = b[i] ?? moved(a[i]!, away);
      return { x: mix(start.x, end.x, u), y: mix(start.y, end.y, u) };
    });
  }
  return state;
}
