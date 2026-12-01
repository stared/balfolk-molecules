import type { Dancer, Position } from '../model.ts';

// While the dance is paused, dancers glance toward the pointer: part of the
// way from where the choreography has them looking to where the pointer is.
// Every number here is a matter of taste, not a measurement.
/** Share of the angle to the pointer that the head takes up; the eyeballs do
 * the rest. There is no cap: a head stopped at a fixed limit points at
 * nothing, and a floor of heads all stopped at the same limit looks blank. */
export const gazeShare = 0.25;
/** How far a pupil travels from the centre of its eye: it stays inside the
 * white (radius 2.5, pupil 1.2). */
export const pupilReach = 1.25;
/** Where the drawing puts a pupil at rest: this far ahead of the eye's centre. */
export const pupilRest = 0.8;
/** Beyond this bearing the pointer is behind the dancer, who lets it go. */
export const gazeBehind = 140;
/** Milliseconds for a head to cover most of the way to its target. */
const settle = 230;
/** The same for the eyeballs, which get there first. */
const dart = 90;
/** Milliseconds for interest to build after a pause, and to fade on Play. */
const interest = 380;

const smooth = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
const wrap = (degrees: number) => ((degrees % 360) + 540) % 360 - 180;

/** How far a dancer would turn their head for a pointer at `pointer`, in
 * degrees to their right, were they giving it their full attention. */
export function glance(dancer: Dancer, pointer: Position): number {
  const dx = pointer.x - dancer.x, dy = pointer.y - dancer.y, distance = Math.hypot(dx, dy);
  // Up the screen is 0 and angles grow clockwise, as body angles do.
  const bearing = wrap(Math.atan2(dx, -dy) * 180 / Math.PI - dancer.angle - (dancer.gazeAngle ?? 0));
  // A pointer passing behind fades out through straight ahead instead of
  // flipping the head from one shoulder to the other; one on top of the
  // dancer has no direction to look in.
  return bearing * gazeShare * (1 - smooth((Math.abs(bearing) - gazeBehind) / (180 - gazeBehind))) * smooth((distance - 10) / 30);
}

/** Where a dancer's pupils go for a pointer at `pointer`, as a shift from
 * their resting place in the head's own axes (x to the dancer's right, y
 * toward the back of the head). The pupils point straight at the pointer from
 * wherever the head ends up, all the way round: a pointer behind the dancer
 * rolls them to the back of the eye. */
export function eyeballs(dancer: Dancer, pointer: Position): Position {
  const dx = pointer.x - dancer.x, dy = pointer.y - dancer.y, near = smooth((Math.hypot(dx, dy) - 10) / 30);
  const facing = dancer.angle + (dancer.gazeAngle ?? 0) + glance(dancer, pointer);
  const bearing = (Math.atan2(dx, -dy) * 180 / Math.PI - facing) * Math.PI / 180;
  return { x: near * pupilReach * Math.sin(bearing), y: near * (pupilRest - pupilReach * Math.cos(bearing)) };
}

export class PointerGaze {
  private attention = 0;
  private readonly pupils = new Map<string, Position>();
  private readonly turns = new Map<string, number>();
  /** Moves every head toward its target over `elapsed` milliseconds.
   * `pointer` is in floor coordinates, absent when it is off the page or
   * the dance is playing. Returns whether any head is still moving. */
  advance(dancers: readonly Dancer[], pointer: Position | undefined, elapsed: number): boolean {
    const step = Math.max(0, Math.min(elapsed, 100));
    this.attention += ((pointer ? 1 : 0) - this.attention) * (1 - Math.exp(-step / interest));
    const ease = 1 - Math.exp(-step / settle), quick = 1 - Math.exp(-step / dart);
    let moving = Math.abs((pointer ? 1 : 0) - this.attention) > 0.002;
    for (const id of this.turns.keys()) if (!dancers.some(d => d.id === id)) { this.turns.delete(id); this.pupils.delete(id); }
    for (const dancer of dancers) {
      const now = this.turns.get(dancer.id) ?? 0;
      const target = pointer ? this.attention * glance(dancer, pointer) : 0;
      const next = now + (target - now) * ease;
      if (Math.abs(target - next) > 0.02) moving = true;
      this.turns.set(dancer.id, Math.abs(next) < 0.001 && !pointer ? 0 : next);
      const eye = this.pupils.get(dancer.id) ?? { x: 0, y: 0 }, aim = pointer ? eyeballs(dancer, pointer) : { x: 0, y: 0 };
      const x = eye.x + (this.attention * aim.x - eye.x) * quick, y = eye.y + (this.attention * aim.y - eye.y) * quick;
      if (Math.hypot(this.attention * aim.x - x, this.attention * aim.y - y) > 0.004) moving = true;
      this.pupils.set(dancer.id, !pointer && Math.hypot(x, y) < 0.001 ? { x: 0, y: 0 } : { x, y });
    }
    return moving;
  }
  /** Degrees to add to a dancer's head direction. */
  turn(id: string): number { return this.turns.get(id) ?? 0; }
  /** Shift of a dancer's pupils from rest, in the head's axes. */
  pupil(id: string): Position { return this.pupils.get(id) ?? { x: 0, y: 0 }; }
  /** Both, as the floor wants them. */
  look(id: string): { turn: number; pupil: Position } { return { turn: this.turn(id), pupil: this.pupil(id) }; }
}
