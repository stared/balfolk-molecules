import { blend } from './rhythm.ts';
import { itemAt } from '../utils/indexed.ts';
import type { Dancer, HandReach, LiveFrame, Position } from '../model.ts';

/** One arrangement of people, alive: where everyone is at any moment of the dance. */
export type Formation = (time: number, cycle: number) => LiveFrame;
/** How fast a dance goes by, to see where dancers will be in a moment. */
export interface Clock { duration: number; millisecondsPerPhrase: number }
interface Pose extends Position { angle: number }
/** A displacement that fades out (`settle`, `arrive`) or builds up (`leave`, `return`).
 * `angle` turns people round the middle of the floor together with their facing, so
 * a line stays a line and a ring stays a ring. Moves add up, so a new change starts at once and never interrupts an earlier one. */
interface Move extends Pose { /** Turning on the spot. */ facing?: number; /** Speed at the start, per millisecond. */ speed?: Position; kind: 'settle' | 'arrive' | 'leave' | 'return'; /** A step out of somebody's way, and back. */ aside?: boolean; elapsed: number; /** Milliseconds it takes. */ length: number }
interface Person { base: Formation; gone: boolean; moves: Move[]; /** Where someone who leaves stood, and for how long they have been leaving. */ left?: { pose: Pose; since: number }; /** Share of walking in how they look, from 0 to 1, and where to. */ walk: number; heading: number; /** Turn from the dance to the walk, kept from flipping sides. */ turn?: number;
  /** Share of the dance in the arms, from 0 (hanging, as anyone walks) to 1. */ ready: number; /** Who they wait for before lifting the arms. */ company?: readonly string[] }
/** How far two people held on when the group last changed. */
interface Grip { hand: HandReach; ids: [string, string]; reach: number }

/** Milliseconds from a click until everyone is in place. */
export const regroupingTime = 2000;
const gripTime = 400;
/** Milliseconds to lift the arms or take hands, once in place. */
export const readyTime = 350;
/** Half the floor in view when the view is not zoomed out. The player keeps it up to
 * date, so that people come in from just out of sight, whatever the window. */
export const stage: Position = { x: 330, y: 200 };
/** Room for a whole dancer. */
const margin = 30;
/** A number from 0 to 1 that differs between people, and from one change to the next. */
function chance(id: string, salt: number): number {
  let n = 2166136261 ^ salt;
  for (const letter of id) n = Math.imul(n ^ letter.charCodeAt(0), 16777619);
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32;
}
/** A piece of floor in view: its middle, and how far the view is zoomed out. */
interface Scene { middle: Position; view: number }
const sceneOf = (state: LiveFrame): Scene => ({ middle: state.middle ?? none, view: state.view ?? 1 });
const inScene = (at: Position, { middle, view }: Scene, room = 14) => Math.abs(at.x - middle.x) < stage.x * view + room && Math.abs(at.y - middle.y) < stage.y * view + room;
/** How far somebody has to walk in a direction (of length one) to be out of view.
 * They pass the same edge of every scene, so that they stay out as the view moves. */
const stepsOut = (from: Position, way: Position, scenes: readonly Scene[]) => Math.max(0, Math.min(...(['x', 'y'] as const).map(side =>
  Math.abs(way[side]) < 1e-6 ? Infinity : Math.max(...scenes.map(({ middle, view }) =>
    (stage[side] * view + margin - (from[side] - middle[side]) * Math.sign(way[side])) / Math.abs(way[side]))))));
const none: Pose = { x: 0, y: 0, angle: 0 };
const nearest = (angle: number) => ((angle % 360) + 540) % 360 - 180;
const viewId = '#view', middleId = '#middle', centreId = (i: number) => `#${i}`;
/** Set off gently and go out of view at full pace, or the reverse. */
const offstage = (u: number) => u * u * (2 - u);
const offstageSlope = (u: number) => 4 * u - 3 * u * u;
const amount = ({ kind, aside, elapsed, length }: Move) => {
  const part = Math.min(1, elapsed / length), u = blend(part);
  if (aside) return 16 * (part * (1 - part)) ** 2;
  if (kind === 'arrive') return offstage(1 - part);
  // Those who leave keep walking for as long as anybody can see them.
  if (kind === 'leave') return offstage(part) + Math.max(0, elapsed / length - 1);
  return 1 - u;
};
/** Change of `amount` in a millisecond. */
const rate = ({ kind, aside, elapsed, length }: Move) => {
  const u = Math.min(1, elapsed / length), slope = 6 * u * (1 - u) / length;
  if (aside) return 32 * u * (1 - u) * (1 - 2 * u) / length;
  if (kind === 'arrive') return -offstageSlope(1 - u) / length;
  if (kind === 'leave') return offstageSlope(u) / length;
  return -slope;
};
/** Displacement and speed of a set of moves right now. */
function sway(moves: readonly Move[]): Position & { vx: number; vy: number } {
  const total = { x: 0, y: 0, vx: 0, vy: 0 };
  for (const m of moves) {
    const a = amount(m), v = rate(m), u = Math.min(1, m.elapsed / m.length);
    const carry = m.length * u * (1 - u) ** 2, slowing = (1 - u) * (1 - 3 * u);
    total.x += m.x * a + (m.speed?.x ?? 0) * carry; total.y += m.y * a + (m.speed?.y ?? 0) * carry;
    total.vx += m.x * v + (m.speed?.x ?? 0) * slowing; total.vy += m.y * v + (m.speed?.y ?? 0) * slowing;
  }
  return total;
}
const headingOf = (x: number, y: number) => Math.atan2(x, -y) * 180 / Math.PI;
const sum = (moves: readonly Move[], of: (move: Move) => number) => moves.reduce((total, move) => total + of(move), 0);

function rotate({ x, y }: Position, degrees: number): Position {
  const a = degrees * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** People, set centres and the view of a frame, all as things that can move. */
function posesOf(state: LiveFrame): Map<string, Pose> {
  const poses = new Map<string, Pose>(state.dancers.map(d => [d.id, d]));
  for (const [i, centre] of (state.centres ?? [none]).entries()) poses.set(centreId(i), { ...centre, angle: 0 });
  poses.set(middleId, { ...(state.middle ?? none), angle: 0 });
  poses.set(viewId, { x: state.view ?? 1, y: state.ring ?? 0, angle: 0 });
  return poses;
}

/** Lets a group change size while it dances on. */
export class Regrouping {
  private formation: Formation;
  private people = new Map<string, Person>();
  private grips = new Map<string, Grip>();
  private sinceChange = 0;
  private changes = 0;
  private goal: Scene = { middle: none, view: 1 };
  private readonly round: boolean;
  /** `round` when everyone dances round the middle of the floor. */
  private readonly clock: Clock | undefined;
  constructor(formation: Formation, round: boolean, clock?: Clock) {
    this.formation = formation;
    this.round = round;
    this.clock = clock;
  }

  get moving(): boolean { return this.people.size > 0; }

  /** Take up another formation at once, with nobody on the way. */
  settle(formation: Formation): void { this.formation = formation; this.people.clear(); this.grips.clear(); }

  change(formation: Formation, time: number, cycle: number): void {
    const before = this.formation, shown = this.frame(time, cycle);
    // Whoever is still out of sight on the way in plans again with the others.
    const seen = sceneOf(shown), visible = new Map(shown.dancers.map(d => [d.id, inScene(d, seen)]));
    const unseen = new Set([...this.people].filter(([id, { moves, gone }]) => !gone && visible.get(id) === false && moves.some(({ kind }) => kind === 'arrive')).map(([id]) => id));
    for (const id of unseen) this.people.delete(id);
    const old = posesOf(before(time, cycle)), next = posesOf(formation(time, cycle));
    for (const id of unseen) old.delete(id);
    const people = new Map<string, Person>();
    this.goal = { middle: next.get(middleId)!, view: next.get(viewId)!.x };
    const scenes = [seen, this.goal], salt = ++this.changes;
    const isPerson = (id: string) => !id.startsWith('#');
    // Everybody walks at their own pace; nobody takes longer than the whole change.
    const pace = (id: string, option: number) => regroupingTime * (0.65 + 0.35 * chance(id + option, salt));
    const ahead = Array.from({ length: looks }, (_, i) => {
      if (!this.clock || !i) return next;
      const at = time + lookAt(i) / this.clock.millisecondsPerPhrase, over = Math.floor(at / this.clock.duration);
      return posesOf(formation(at - over * this.clock.duration, cycle + over));
    });
    const dancing = (id: string) => ahead.map(poses => poses.get(id)!);
    const tracks = new Map<string, Track>();
    /** Look ahead, and take the option that is short, clear of the others and one's own. */
    const choose = (id: string, poses: readonly Pose[], moves: readonly Move[], options: readonly Move[], cost: (option: Move) => number): Move => {
      let best = options[0]!, least = Infinity, chosen: Track = [];
      for (const [i, option] of options.entries()) {
        const way = track(poses, [...moves, option]);
        let total = cost(option) + 0.6 * chance(id + i, salt);
        for (const [other, theirs] of tracks) if (other !== id) total += 12 * crowding(way, theirs);
        if (total < least) { least = total; best = option; chosen = way; }
      }
      tracks.set(id, chosen);
      return best;
    };
    /** Every direction out of view from a place, each at a few paces. */
    const ways = (id: string, from: Pose, kind: 'arrive' | 'leave'): Move[] => Array.from({ length: 120 }, (_, i) => {
      const a = i * Math.PI / 12, way = { x: Math.cos(a), y: Math.sin(a) }, far = stepsOut(from, way, scenes);
      return { x: way.x * far, y: way.y * far, angle: 0, kind, elapsed: 0, length: pace(id, Math.floor(i / 24)) * (kind === 'leave' ? 0.8 : 1) };
    });
    /** Short ways are better, and nobody cuts through a ring of joined hands. */
    const distance = (from: Pose) => (option: Move) => {
      const far = Math.hypot(option.x, option.y), inward = -(from.x * option.x + from.y * option.y) / ((far || 1) * (Math.hypot(from.x, from.y) || 1));
      return far / 250 + (this.round ? 8 * Math.max(0, inward + 0.1) : 0);
    };
    const arriving: [string, Pose][] = [];
    for (const [id, pose] of next) {
      const person = this.people.get(id);
      let moves = [...person?.moves ?? []];
      const was = person?.gone ? stopped(person, posesOf(person.base(time, cycle)).get(id)!) : old.get(id);
      const mark = id.startsWith('#');
      if (!was) {
        // A new set has its floor drawn once its people stand there.
        if (mark) moves.push({ ...none, kind: 'settle', elapsed: 0, length: regroupingTime });
        else arriving.push([id, pose]);
      } else {
        const between = nearest(was.angle - pose.angle), turned = sum(moves, m => m.angle * amount(m));
        const shiftBy = (angle: number) => {
          const from = rotate(was, turned), to = rotate(pose, turned + angle);
          return { x: from.x - to.x, y: from.y - to.y, angle, facing: between - angle };
        };
        let shift = shiftBy(this.round ? between : 0);
        // Mid-swing, people face anywhere: go round by where they stand instead.
        if (this.round && Math.hypot(shift.x, shift.y) > 60) shift = shiftBy(nearest((Math.atan2(was.y, was.x) - Math.atan2(pose.y, pose.x)) * 180 / Math.PI));
        if (Math.hypot(shift.x, shift.y) > 1e-6 || Math.abs(between) > 1e-6) {
          moves.push({ ...shift, kind: 'settle', elapsed: 0, length: regroupingTime });
        }
        // Called back on the way out: turn round in one curve.
        if (person?.gone) {
          const out = sway(moves.filter(({ kind }) => kind === 'leave'));
          moves = moves.filter(({ kind }) => kind !== 'leave');
          moves.push({ x: out.x, y: out.y, angle: 0, speed: { x: out.vx, y: out.vy }, kind: 'return', elapsed: 0, length: regroupingTime });
        }
      }
      if (moves.length) people.set(id, { base: formation, gone: false, moves, walk: person?.walk ?? 0, ready: person?.ready ?? 1, ...(person?.company ? { company: person.company } : {}), heading: person?.heading ?? 0, ...(person?.turn === undefined ? {} : { turn: person.turn }) });
    }
    for (const id of next.keys()) if (isPerson(id) && old.has(id)) tracks.set(id, track(dancing(id), people.get(id)?.moves ?? []));
    this.makeRoom(people, tracks, dancing);
    for (const [id, person] of this.people) if (person.gone && !next.has(id)) tracks.set(id, track(Array<Pose>(looks).fill(person.left!.pose), person.moves));
    for (const id of new Set([...old.keys(), ...this.people.keys()])) {
      if (next.has(id) || id.startsWith('#')) continue;
      const person = this.people.get(id);
      if (!person?.gone) {
        const from = old.get(id)!, away = choose(id, Array<Pose>(looks).fill(from), person?.moves ?? [], ways(id, from, 'leave'), distance(from));
        people.set(id, { walk: 0, ready: 1, heading: headingOf(away.x, away.y), ...person, base: before, gone: true, left: { pose: old.get(id)!, since: 0 }, moves: [...person?.moves ?? [], away] });
        continue;
      }
      people.set(id, person);
      // The view has opened up meanwhile: walk on until out of it.
      const out = person.moves.filter(({ kind }) => kind === 'leave'), x = sum(out, m => m.x), y = sum(out, m => m.y), far = Math.hypot(x, y);
      const place = person.left!.pose;
      const more = far < 1 ? 0 : stepsOut({ x: place.x + x, y: place.y + y }, { x: x / far, y: y / far }, scenes);
      if (more > margin) person.moves.push({ x: x / far * more, y: y / far * more, angle: 0, kind: 'leave', elapsed: 0, length: pace(id, 0) });
    }
    const posed = new Set(formation(time, cycle).dancers.filter(d => d.arms).map(d => d.id));
    for (const [id, pose] of arriving) {
      // Into a fast turn, a couple comes side by side: two ways of their own would cross.
      const together = arriving.filter(([other, at]) => other !== id && Math.hypot(at.x - pose.x, at.y - pose.y) < 50).flatMap(([other]) => people.get(other)?.moves ?? []).map((move): Move => {
        const far = Math.hypot(move.x, move.y) || 1, longer = Math.max(1, stepsOut(pose, { x: move.x / far, y: move.y / far }, scenes) / far);
        return { ...move, x: move.x * longer, y: move.y * longer };
      });
      const way = choose(id, dancing(id), [], [...ways(id, pose, 'arrive'), ...together], distance(pose));
      people.set(id, { base: formation, gone: false, moves: [way], walk: 1, ready: 0, heading: headingOf(-way.x, -way.y),
        // Nobody strikes a pose alone: wait until the whole set stands there.
        ...(posed.has(id) ? { company: arriving.filter(([, other]) => Math.hypot(other.x - pose.x, other.y - pose.y) < 150).map(([other]) => other) } : {}) });
    }
    this.people = people;
    this.formation = formation;
    this.sinceChange = 0;
    const grips = new Map<string, Grip>();
    const target = formation(time, cycle);
    for (const [state, held] of [[target, false], [shown, true]] as const) for (const hand of state.hands) {
      const ids = hand.dancers.map(i => itemAt(state.dancers, i).id) as [string, string];
      grips.set(pairKey(ids), { hand, ids, reach: held ? hand.reach : 0 });
    }
    this.grips = grips;
  }

  /** Two people whose ways to their new places cross step aside for each other, each to
   * their own side, unless that would bring them closer to somebody else. */
  private makeRoom(people: Map<string, Person>, tracks: Map<string, Track>, dancing: (id: string) => readonly Pose[]): void {
    const near = (id: string, way: Track) => [...tracks].reduce((total, [other, theirs]) => other === id ? total : total + crowding(way, theirs) ** 2, 0);
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      const ids = [...tracks.keys()];
      for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) {
        const { at, gap, offset, along } = meeting(tracks.get(a)!, tracks.get(b)!);
        const walkers = [a, b].filter(id => people.get(id)?.moves.length);
        if (gap >= tight || !walkers.length) continue;
        const far = Math.hypot(along.x, along.y);
        if (far < 1) continue;
        const across = { x: -along.y / far, y: along.x / far }, side = offset.x * across.x + offset.y * across.y < 0 ? -1 : 1;
        // Near the start or the end of the change there is no time to step aside.
        const share = amount({ ...none, kind: 'settle', aside: true, elapsed: at, length: regroupingTime });
        const room = Math.min(36, (roomy - gap) / Math.max(0.3, share)) / walkers.length;
        let best: [number, Map<string, Move>] = [walkers.reduce((total, id) => total + near(id, tracks.get(id)!), 0), new Map()];
        for (const way of [side, -side]) {
          const tried = new Map(walkers.map((id): [string, Move] => [id, { x: across.x * room * way * (id === a ? 1 : -1), y: across.y * room * way * (id === a ? 1 : -1), angle: 0, kind: 'settle', aside: true, elapsed: 0, length: regroupingTime }]));
          const was = new Map(walkers.map(id => [id, tracks.get(id)!]));
          for (const [id, move] of tried) tracks.set(id, track(dancing(id), [...people.get(id)!.moves, move]));
          const total = walkers.reduce((sum, id) => sum + near(id, tracks.get(id)!), 0);
          for (const [id, track] of was) tracks.set(id, track);
          if (total < best[0] - 0.01) best = [total, tried];
        }
        for (const [id, move] of best[1]) {
          people.get(id)!.moves.push(move);
          tracks.set(id, track(dancing(id), people.get(id)!.moves));
          changed = true;
        }
      }
      if (!changed) return;
    }
  }

  advance(milliseconds: number): void {
    const step = Math.max(0, milliseconds);
    for (const { moves } of this.people.values()) for (const move of moves) move.elapsed += step;
    const pan = sway(this.people.get(middleId)?.moves ?? []), zoom = sway(this.people.get(viewId)?.moves ?? []);
    const scene = { middle: { x: this.goal.middle.x + pan.x, y: this.goal.middle.y + pan.y }, view: this.goal.view + zoom.x };
    // First walk in, then take one's place, and only then lift the arms or take hands.
    const coming = new Set([...this.people].filter(([, { gone, moves }]) => !gone && moves.some(({ kind, elapsed, length }) => (kind === 'arrive' || kind === 'return') && elapsed < length)).map(([id]) => id));
    for (const [id, person] of this.people) {
      const waits = person.gone || coming.has(id) || !!person.company?.some(other => coming.has(other));
      person.ready = Math.max(0, Math.min(1, person.ready + (waits ? -step : step) / readyTime));
      if (person.left) person.left.since += step;
      // Turn at a human pace: to the walk, and back to the dance before arriving.
      const walks = person.moves.filter(({ kind }) => kind !== 'settle'), { vx, vy } = sway(walks);
      const onTheWay = person.gone || walks.some(({ elapsed, length }) => elapsed < length - 900);
      person.walk = Math.max(0, Math.min(1, person.walk + (onTheWay ? step / 600 : -step / 800)));
      if (Math.hypot(vx, vy) > 0.03) {
        const turn = nearest(headingOf(vx, vy) - person.heading);
        person.heading += person.walk ? Math.max(-0.4 * step, Math.min(0.4 * step, turn)) : turn;
      }
      const done = person.moves.every(move => move.elapsed >= move.length) && (person.gone || person.ready === 1);
      if (done && !(person.left && inScene(moved(person.left.pose, person.moves), scene, 2 * margin))) this.people.delete(id);
      else person.moves = person.moves.filter(({ kind, elapsed, length }) => elapsed < length || kind !== 'settle');
    }
    this.sinceChange += step;
  }

  frame(time: number, cycle: number): LiveFrame {
    const target = this.formation(time, cycle);
    if (!this.moving) return target;
    const states = new Map([[this.formation, target]]);
    const evaluate = (formation: Formation) => {
      if (!states.has(formation)) states.set(formation, formation(time, cycle));
      return states.get(formation)!;
    };
    const place = (id: string, pose: Pose) => {
      const moves = this.people.get(id)?.moves ?? [], turned = sum(moves, m => m.angle * amount(m)), at = rotate(pose, turned);
      return {
        x: at.x + sway(moves).x, y: at.y + sway(moves).y, angle: pose.angle + turned + sum(moves, m => (m.facing ?? 0) * amount(m)),
      };
    };
    const busy = new Map<string, number>();
    const show = (dancer: Dancer): Dancer => {
      const person = this.people.get(dancer.id);
      if (!person) return dancer;
      const shown = { ...dancer, ...place(dancer.id, person.gone ? stopped(person, dancer) : dancer) };
      const walks = person.moves.filter(({ kind }) => kind !== 'settle');
      const walk = blend(person.walk);
      // Arms hang by the sides on the way, and come up for the dance.
      const ready = blend(person.ready);
      if (ready < 1) {
        busy.set(dancer.id, 1 - ready);
        const low = (hand: Position, side: number) => ({ x: 13 * side + (hand.x - 13 * side) * ready, y: hand.y * ready });
        if (dancer.arms) shown.arms = { left: low(dancer.arms.left, -1), right: low(dancer.arms.right, 1) };
        // Nor does anybody hop, stamp or twist on the way.
        for (const part of ['sink', 'elevation', 'hipAngle', 'stampLeft', 'stampRight'] as const) if (dancer[part]) shown[part] = dancer[part] * ready;
        if (dancer.bodyLean) shown.bodyLean = { x: dancer.bodyLean.x * ready, y: dancer.bodyLean.y * ready };
      }
      if (!walk || !walks.length) { delete person.turn; return shown; }
      const since = Math.max(...walks.map(m => m.elapsed)), turn = person.heading - shown.angle;
      person.turn = person.turn === undefined ? nearest(turn) : person.turn + nearest(turn - person.turn);
      const angle = shown.angle + walk * person.turn;
      const step = since / 400 + chance(dancer.id, 0), foot = Math.floor(step) % 2 ? 1 : -1;
      const weight = -foot + 2 * foot * blend((step % 1) / 0.4);
      return { ...shown, angle, gazeAngle: (dancer.gazeAngle ?? 0) * (1 - walk), weight: weight * walk + (dancer.weight ?? target.weight) * (1 - walk) };
    };
    const dancers = target.dancers.map(show);
    for (const [id, person] of this.people) if (person.gone && !id.startsWith('#'))
      dancers.push(show(evaluate(person.base).dancers.find(d => d.id === id)!));

    const index = new Map(dancers.map((d, i) => [d.id, i]));
    const hands: HandReach[] = [];
    const joined = new Set<string>(), settled = blend(this.sinceChange / gripTime);
    for (const hand of target.hands) {
      const pair = hand.dancers.map(i => itemAt(target.dancers, i)) as [Dancer, Dancer], ids = pair.map(d => d.id) as [string, string];
      const key = pairKey(ids), places = ids.map(id => index.get(id)!) as [number, number];
      joined.add(key);
      // Hands meet once the two stand about as close as they will while dancing.
      const [a, b] = places.map(i => itemAt(dancers, i)) as [Dancer, Dancer];
      const far = Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y);
      const free = Math.max(...ids.map(id => busy.get(id) ?? 0));
      const reach = hand.reach * (1 - blend((far - 20) / 70)) * (1 - free), grip = this.grips.get(key);
      hands.push({ ...hand, dancers: places, reach: grip ? grip.reach + (reach - grip.reach) * settled : reach });
    }
    // Neighbours no longer let go.
    if (settled < 1) for (const [key, { hand, ids, reach }] of this.grips) {
      const places = ids.map(id => index.get(id));
      if (!joined.has(key) && reach > 0 && places.every(i => i !== undefined)) hands.push({ ...hand, dancers: places as [number, number], reach: reach * (1 - settled) });
    }

    const poses = posesOf(target), { x: view, y: ring } = place(viewId, poses.get(viewId)!), { x, y } = place(middleId, poses.get(middleId)!);
    const state: LiveFrame = { ...target, dancers, hands, view, middle: { x, y } };
    // Floor marks never slide: they are drawn where people have settled.
    const drawn = Math.abs(ring - (target.ring ?? 0)) < 0.5;
    state.centres = drawn ? [...poses].filter(([id]) => id.startsWith('#') && id !== viewId && id !== middleId && !this.people.has(id)).map(([, { x, y }]) => ({ x, y })) : [];
    return state;
  }
}
/** Those who leave stop dancing as they walk off. */
function stopped({ left }: Person, live: Pose): Pose {
  if (!left) return live;
  const u = blend(left.since / 500);
  return { x: live.x + (left.pose.x - live.x) * u, y: live.y + (left.pose.y - live.y) * u, angle: live.angle + nearest(left.pose.angle - live.angle) * u };
}
/** Where somebody will be at each look ahead. */
type Track = readonly Position[];
const looks = 14;
const lookAt = (i: number) => i * regroupingTime / (looks - 1);
/** Place on the floor once the moves are added to where the dance has them. */
function moved(pose: Pose, moves: readonly Move[]): Position {
  const at = rotate(pose, sum(moves, m => m.angle * amount(m))), by = sway(moves);
  return { x: at.x + by.x, y: at.y + by.y };
}
const track = (poses: readonly Pose[], moves: readonly Move[]): Track =>
  poses.map((pose, i) => moved(pose, moves.map(m => ({ ...m, elapsed: m.elapsed + lookAt(i) }))));
/** Closer than this, two people on their way step aside, to about `roomy`. */
const tight = 24, roomy = 32;
/** When two people are closest, how close, and how they pass. */
function meeting(a: Track, b: Track): { at: number; gap: number; offset: Position; along: Position } {
  let best = { at: 0, gap: Infinity, offset: none as Position, along: none as Position };
  for (let i = 1; i < a.length; i++) {
    // Also between two looks, as if both walked straight on.
    const x = a[i - 1]!.x - b[i - 1]!.x, y = a[i - 1]!.y - b[i - 1]!.y, dx = a[i]!.x - b[i]!.x - x, dy = a[i]!.y - b[i]!.y - y;
    const u = Math.max(0, Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy || 1))), offset = { x: x + dx * u, y: y + dy * u };
    const gap = Math.hypot(offset.x, offset.y);
    if (gap < best.gap) best = { at: lookAt(i - 1 + u), gap, offset, along: { x: dx, y: dy } };
  }
  return best;
}
/** How much two people get in each other's way: 0 when they never come close. */
const crowding = (a: Track, b: Track) => Math.max(0, 1 - meeting(a, b).gap / 40);

/** How far to turn `next` round the middle so that everyone walks as little as
 * possible: a ring has no fixed compass direction. In radians. */
export function closestTurn(old: LiveFrame, next: LiveFrame): number {
  const people = new Map(old.dancers.map(d => [d.id, d]));
  let dot = 0, cross = 0;
  for (const target of next.dancers) {
    const person = people.get(target.id);
    if (!person) continue;
    dot += target.x * person.x + target.y * person.y;
    cross += target.x * person.y - target.y * person.x;
  }
  return Math.atan2(cross, dot);
}
const pairKey = (ids: readonly string[]) => [...ids].sort().join(' ');
