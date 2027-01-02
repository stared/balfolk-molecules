import { closestTurn, Regrouping, type Clock, type Formation } from './regrouping.ts';
import type { GroupSize, LiveFrame } from '../model.ts';

type Choreography = (time: number, cycle: number, count: number) => LiveFrame;

/** A group without couples that people join and leave while it dances on. The
 * choreography keeps a dancer's id whatever the size of the group. */
export class GroupLive {
  private people: number;
  private rotation = 0;
  private readonly size: GroupSize;
  private choreography: Choreography;
  private readonly regrouping: Regrouping;
  constructor(size: GroupSize, choreography: Choreography, count = size.usual, clock?: Clock) {
    this.size = size;
    this.choreography = choreography;
    this.people = this.allowed(count) ? count : size.usual;
    this.regrouping = new Regrouping(this.formation(this.people, 0), !!size.round, clock);
  }
  private allowed(count: number): boolean {
    return Number.isInteger(count) && count >= this.size.min && count <= this.size.max && (count - this.size.min) % (this.size.step ?? 1) === 0;
  }
  get count(): number { return this.people; }
  get moving(): boolean { return this.regrouping.moving; }
  get canAdd(): boolean { return this.allowed(this.count + (this.size.step ?? 1)); }
  get canRemove(): boolean { return this.allowed(this.count - (this.size.step ?? 1)); }

  change(action: 'add' | 'remove', cycle: number, time = 0): boolean {
    const count = this.count + (action === 'add' ? 1 : -1) * (this.size.step ?? 1);
    if (!this.allowed(count)) return false;
    const rotation = this.size.round ? closestTurn(this.formation(this.count, this.rotation)(time, cycle), this.choreography(time, cycle, count)) : 0;
    this.people = count;
    this.rotation = rotation;
    this.regrouping.change(this.formation(count, rotation), time, cycle);
    return true;
  }
  /** Dance another version from here on, with the same people. */
  become(choreography: Choreography, cycle: number, time = 0): void {
    if (this.size.round) this.rotation = closestTurn(this.formation(this.people, this.rotation)(time, cycle), choreography(time, cycle, this.people));
    this.choreography = choreography;
    this.regrouping.change(this.formation(this.people, this.rotation), time, cycle);
  }
  advance(milliseconds: number): void { this.regrouping.advance(milliseconds); }
  /** Settle at once, back in the opening position. */
  restart(count = this.count): void {
    if (this.allowed(count)) this.people = count;
    this.rotation = 0;
    this.regrouping.settle(this.formation(this.people, 0));
  }
  frame(time: number, cycle: number): LiveFrame { return this.regrouping.frame(time, cycle); }

  private formation(count: number, rotation: number): Formation {
    const cos = Math.cos(rotation), sin = Math.sin(rotation);
    const { choreography } = this;
    return (time, cycle) => {
      const state = choreography(time, cycle, count);
      return !rotation ? state : { ...state, dancers: state.dancers.map(d => ({
        ...d, x: d.x * cos - d.y * sin, y: d.x * sin + d.y * cos, angle: d.angle + rotation * 180 / Math.PI,
      })) };
    };
  }
}
