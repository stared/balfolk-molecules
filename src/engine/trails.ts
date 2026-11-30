import type { Position } from '../model.ts';

/** How far back a trail reaches in the link previews, in phrases: short enough
 * that a swinging couple leaves arcs, not closed rings. */
export const trailPhrases = 0.8;
/** The longest trail the player offers, in phrases. */
export const longestTrail = 4;
/** Trail length for a slider position from 0 to 1. Squared, so most of the
 * slider's travel is spent on short trails, where a small change shows. */
export const trailLength = (position: number): number => longestTrail * position ** 2;

/** One disc of a trail. `age` runs from 0 (about to fade out) to 1 (now), so
 * the trail grows and darkens toward the dancer. The opacity is scaled by the
 * `distance` travelled since the previous disc, so the tint depends on the age
 * of the trail and not on how fast the dancer moved. */
export function trailDisc(age: number, distance: number): { radius: number; opacity: number } {
  const radius = 2 + 10 * age ** 1.5, tint = 0.04 + 0.5 * age ** 2;
  return { radius, opacity: 1 - (1 - tint) ** (distance / (2 * radius)) };
}

export interface TrailDisc extends Position { radius: number; opacity: number; follower: boolean }
interface Mark extends Position { time: number }
/** Floor units between the discs of a trail drawn while the dance plays. */
const spacing = 3;

/** The paths dancers actually took on screen, whatever produced them: the
 * choreography, an improvised crossing or a circle that is changing size. */
export class Trails {
  private readonly paths = new Map<string, { follower: boolean; marks: Mark[] }>();
  private time: number | undefined;
  /** How far back the trails reach, in phrases; 0 draws none. */
  length = 0;

  clear(): void { this.paths.clear(); this.time = undefined; }

  /** `time` is in phrases and keeps growing across cycles. A jump, backwards
   * or far ahead (a seek or a restart), starts the trails afresh. */
  record(time: number, dancers: readonly (Position & { id: string; follower: boolean })[]): void {
    if (this.time !== undefined && (time < this.time - 0.05 || time > this.time + 0.25)) this.clear();
    // Music can report a moment marginally earlier than the last one.
    if (this.time !== undefined && time < this.time) return;
    if (this.length <= 0) return this.clear();
    const before = this.time ?? time;
    this.time = time;
    const present = new Set(dancers.map(d => d.id));
    for (const id of this.paths.keys()) if (!present.has(id)) this.paths.delete(id);
    for (const dancer of dancers) {
      let path = this.paths.get(dancer.id);
      if (!path) this.paths.set(dancer.id, path = { follower: dancer.follower, marks: [{ x: dancer.x, y: dancer.y, time }] });
      path.follower = dancer.follower;
      // Marks are laid at even distances along the way, so a fast dancer
      // leaves no gaps and one standing still leaves no dark blob.
      let last = path.marks.at(-1)!;
      const start = last, total = Math.hypot(dancer.x - start.x, dancer.y - start.y);
      for (let along = spacing; along <= total; along += spacing) {
        const part = along / total;
        last = { x: start.x + (dancer.x - start.x) * part, y: start.y + (dancer.y - start.y) * part, time: Math.max(start.time, before) + (time - Math.max(start.time, before)) * part };
        path.marks.push(last);
      }
      const expired = path.marks.findIndex(mark => mark.time > time - this.length);
      // The newest mark stays, as the point the next ones are measured from.
      path.marks.splice(0, expired < 0 ? path.marks.length - 1 : expired);
    }
  }

  discs(): TrailDisc[] {
    const time = this.time;
    if (time === undefined || this.length <= 0) return [];
    return [...this.paths.values()].flatMap(({ follower, marks }) => marks.flatMap(mark => {
      const age = 1 - (time - mark.time) / this.length;
      return age > 0 ? [{ x: mark.x, y: mark.y, follower, ...trailDisc(age, spacing) }] : [];
    }));
  }
}
