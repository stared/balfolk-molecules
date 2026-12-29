/** Beyond this many seconds the music was moved on purpose, so the picture jumps with it. */
const seekGap = 0.75;
/** Seconds over which most of a smaller difference is absorbed. */
const settling = 0.25;

/** Recording time for drawing. A player reports its clock late when it starts
 * and may then correct it backwards, which would jerk the dancers. This clock
 * runs evenly beside it, never goes back, and closes small gaps gradually. */
export class MusicClock {
  private shown: number | undefined;
  private reported: number | undefined;
  /** Seconds drawn while the player still reported the same time. */
  private waiting = 0;

  /** Start from an exact place, after a seek or a change of recording. */
  set(seconds: number | undefined): void { this.shown = seconds; }

  /** The time to draw. `elapsed` is the seconds of playback since the last call, zero while paused. */
  follow(reported: number, elapsed: number): number {
    // A stalled player holds the dancers still too.
    this.waiting += elapsed;
    if (reported === this.reported && this.shown !== undefined && Math.abs(reported - this.shown) <= seekGap) return this.shown;
    elapsed = Math.min(this.waiting, 0.1); this.waiting = 0; this.reported = reported;
    if (this.shown === undefined || Math.abs(reported - this.shown - elapsed) > seekGap) return this.shown = reported;
    const gap = reported - this.shown - elapsed;
    const step = elapsed + gap * (1 - Math.exp(-elapsed / settling));
    return this.shown += Math.max(0, Math.min(2 * elapsed, step));
  }

  /** The music stands still but the app did not stop it: close any small gap that is left. */
  settle(reported: number, elapsed: number): void {
    if (this.shown !== undefined) this.shown += (reported - this.shown) * (1 - Math.exp(-elapsed / settling * 4));
  }
}
