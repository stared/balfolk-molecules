import test from 'node:test';
import assert from 'node:assert/strict';
import { PointerGaze, eyeballs, glance, gazeBehind, gazeShare, pupilReach, pupilRest } from '../src/ui/gaze.ts';
import type { Dancer } from '../src/model.ts';

/** The glance a pointer 40 degrees to one side earns. */
const partWay = 40 * gazeShare;
const dancer = (angle = 0, x = 0, y = 0, gazeAngle = 0): Dancer => ({ x, y, angle, gazeAngle, slot: 0, id: 'A' });
/** A pointer 100 away at `bearing` degrees clockwise from up the screen. */
const at = (bearing: number, distance = 100) => ({ x: distance * Math.sin(bearing * Math.PI / 180), y: -distance * Math.cos(bearing * Math.PI / 180) });
const run = (gaze: PointerGaze, d: Dancer, pointer: ReturnType<typeof at> | undefined, milliseconds: number) => {
  let largest = 0;
  for (let t = 0; t < milliseconds; t += 16) { const before = gaze.turn('A'); gaze.advance([d], pointer, 16); largest = Math.max(largest, Math.abs(gaze.turn('A') - before)); }
  return largest;
};

test('a glance goes part of the way to the pointer, on the right side, growing all the way round to the shoulder', () => {
  assert.equal(glance(dancer(), at(0)), 0);
  assert.ok(Math.abs(glance(dancer(), at(40)) - partWay) < 1e-9 && partWay < 40, 'Part of the way to a pointer ahead and to the right');
  assert.ok(Math.abs(glance(dancer(), at(-40)) + partWay) < 1e-9);
  // No cap: every extra degree of pointer earns the same extra turn of the head.
  for (let bearing = -gazeBehind; bearing <= gazeBehind; bearing += 1) assert.ok(Math.abs(glance(dancer(), at(bearing)) - bearing * gazeShare) < 1e-9);
  // The same pointer, seen by a dancer who faces another way or already looks aside.
  assert.ok(Math.abs(glance(dancer(90), at(130)) - partWay) < 1e-9);
  assert.ok(Math.abs(glance(dancer(0, 0, 0, 30), at(70)) - partWay) < 1e-9);
  for (let bearing = -180; bearing <= 180; bearing += 1) assert.ok(Math.abs(glance(dancer(), at(bearing))) < 90, 'Nobody looks backwards');
});

test('a pointer passing behind, or over the dancer, is let go without a flip', () => {
  assert.ok(Math.abs(glance(dancer(), at(180))) < 1e-9 && Math.abs(glance(dancer(), at(-179.9))) < 0.1);
  assert.equal(glance(dancer(), at(60, 5)), 0);
  let before = glance(dancer(), at(-180));
  for (let bearing = -179.5; bearing <= 180; bearing += 0.5) {
    const now = glance(dancer(), at(bearing));
    assert.ok(Math.abs(now - before) < 2, `no jump at ${bearing}`); before = now;
  }
});

test('heads ease toward the pointer after a pause and settle there', () => {
  const gaze = new PointerGaze(), d = dancer();
  assert.ok(gaze.advance([d], at(40), 16));
  assert.ok(gaze.turn('A') < 0.1, 'Barely moved in the first frame');
  const largest = run(gaze, d, at(40), 6000);
  assert.ok(largest < 2, `No more than two degrees a frame, was ${largest}`);
  assert.ok(Math.abs(gaze.turn('A') - partWay) < 0.2);
  assert.equal(gaze.advance([d], at(40), 16), false, 'Settled: nothing left to redraw');
});

test('a pointer that jumps across the floor is followed smoothly', () => {
  const gaze = new PointerGaze(), d = dancer();
  run(gaze, d, at(60), 6000);
  const largest = run(gaze, d, at(-60), 5000);
  assert.ok(largest < 6, `was ${largest}`);
  assert.ok(Math.abs(gaze.turn('A') + 60 * gazeShare) < 0.2);
});

test('on Play, or when the pointer leaves, heads return to the choreography and stay there', () => {
  const gaze = new PointerGaze(), d = dancer();
  run(gaze, d, at(60), 6000);
  const largest = run(gaze, d, undefined, 8000);
  assert.ok(largest < 6);
  assert.equal(gaze.turn('A'), 0);
  assert.equal(gaze.advance([d], undefined, 16), false);
  // Interest has to build again; it does not snap back to where it was.
  gaze.advance([d], at(60), 16);
  assert.ok(gaze.turn('A') < 0.5);
});

test('a long gap between frames cannot fling a head', () => {
  const gaze = new PointerGaze(), d = dancer();
  gaze.advance([d], at(90), 60000);
  assert.ok(gaze.turn('A') < 8);
});

test('the eyeballs do most of the looking, and look all the way round', () => {
  // Position of a pupil from the centre of its eye, in the head's axes.
  const pupil = (bearing: number) => { const shift = eyeballs(dancer(), at(bearing)); return { x: shift.x, y: shift.y - pupilRest }; };
  assert.ok(Math.abs(eyeballs(dancer(), at(0)).x) < 1e-9 && eyeballs(dancer(), at(0)).y < 0, 'Ahead: a little further forward');
  assert.ok(gazeShare < 0.5, 'The head takes the smaller share');
  for (let bearing = -180; bearing <= 180; bearing += 1) {
    const { x, y } = pupil(bearing);
    assert.ok(Math.abs(Math.hypot(x, y) - pupilReach) < 1e-9 && pupilReach + 1.2 <= 2.5, 'Inside the white of the eye');
    // Head turn plus the pupil's own angle add up to the pointer's bearing.
    const seen = glance(dancer(), at(bearing)) + Math.atan2(x, -y) * 180 / Math.PI;
    assert.ok(Math.abs(((seen - bearing) % 360 + 540) % 360 - 180) < 1e-6, `aimed at ${bearing}`);
  }
  assert.ok(pupil(180).y > 1 && pupil(140).y > 0, 'A pointer behind rolls the pupils to the back of the eye');
  assert.ok(Math.hypot(pupil(179.9).x - pupil(-179.9).x, pupil(179.9).y - pupil(-179.9).y) < 0.02, 'No jump as it passes behind');
  assert.deepEqual(eyeballs(dancer(), at(60, 5)), { x: 0, y: 0 });
});

test('pupils dart ahead of the head, ease, and come back to rest', () => {
  const gaze = new PointerGaze(), d = dancer();
  let largest = 0, before = gaze.pupil('A');
  for (let t = 0; t < 4000; t += 16) {
    gaze.advance([d], at(t < 2000 ? 120 : -120), 16);
    const now = gaze.pupil('A'); largest = Math.max(largest, Math.hypot(now.x - before.x, now.y - before.y)); before = now;
    if (t === 320) assert.ok(Math.hypot(now.x, now.y) / Math.hypot(...Object.values(eyeballs(d, at(120)))) > gaze.turn('A') / glance(d, at(120)), 'Eyes get there before the head');
  }
  assert.ok(largest < 0.5, `was ${largest}`);
  const aim = eyeballs(d, at(-120));
  assert.ok(Math.hypot(before.x - aim.x, before.y - aim.y) < 0.02);
  for (let t = 0; t < 8000; t += 16) gaze.advance([d], undefined, 16);
  assert.deepEqual(gaze.pupil('A'), { x: 0, y: 0 });
  assert.equal(gaze.advance([d], undefined, 16), false);
});
