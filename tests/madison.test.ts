import test from 'node:test';
import assert from 'node:assert/strict';
import { madisonFrame as frame, madisonBigTurnFrame, madisonWindUp } from '../src/dances/madison.ts';
import { itemAt } from '../src/utils/indexed.ts';
import type { Dancer, Position } from '../src/model.ts';

const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y);
const turned = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;
const at = (count: number, cycle = 0) => frame(count / 4, cycle);
/** Where a dancer is from home, in the axes they started the cycle with. */
const moved = (count: number, cycle = 0) => {
  const d = itemAt(at(count, cycle).dancers, 0), home = itemAt(at(0, cycle).dancers, 0);
  const a = home.angle * Math.PI / 180, dx = d.x - home.x, dy = d.y - home.y;
  return { right: dx * Math.cos(a) + dy * Math.sin(a), forward: dx * Math.sin(a) - dy * Math.cos(a) };
};

test('nothing jumps: places and facing flow through the dance and into the next wall', () => {
  const step = 0.002;
  for (const cycle of [0, 1, 3]) for (let time = step; time <= 4; time += step) {
    const before = frame(time - step, cycle), after = time > 4 - step / 2 ? frame(0, cycle + 1) : frame(time, cycle);
    after.dancers.forEach((d, i) => {
      const was = itemAt(before.dancers, i);
      assert.ok(distance(d, was) < 1, `place at ${time}`);
      assert.ok(Math.abs(turned(was.angle, d.angle)) < 5, `facing at ${time}`);
    });
  }
});

test('sixteen counts: right, left, back, forward, each from the dancer\'s own facing', () => {
  for (const cycle of [0, 1, 2, 3]) {
    const right = moved(3.5, cycle), home = moved(7.5, cycle), behind = moved(11.5, cycle), end = moved(15, cycle);
    assert.ok(right.right > 25 && Math.abs(right.forward) < 1e-6, 'three steps to the right');
    assert.ok(Math.hypot(home.right, home.forward) < 1e-6, 'and three back to the left');
    assert.ok(behind.forward < -25 && Math.abs(behind.right) < 1e-6, 'three steps backwards');
    assert.ok(Math.hypot(end.right, end.forward) < 1e-6, 'forward again before the switch');
  }
});

test('the default quarter turn and optional big turn reach the same next wall', () => {
  for (const cycle of [0, 1, 2, 3]) {
    const start = itemAt(at(0, cycle).dancers, 0).angle;
    let previous = start;
    for (let i = 0; i <= 32; i++) {
      const pose = itemAt(at(14 + i / 16, cycle).dancers, 0);
      assert.ok(pose.angle >= previous && pose.angle <= start + 90);
      assert.equal(pose.bodyLean!.x, 0);
      previous = pose.angle;
    }
    assert.equal(previous, start + 90);
    assert.equal(turned(previous, itemAt(madisonBigTurnFrame(4, cycle).dancers, 0).angle), 0);
  }
});

test('a wind-up to the right, then three quarters to the left on the spot; four times bring the floor home', () => {
  // Angles grow clockwise on screen, which is to the dancer's right.
  const facing = (count: number, cycle: number) => itemAt(madisonBigTurnFrame(count / 4, cycle).dancers, 0).angle;
  for (const cycle of [0, 1, 2, 3]) {
    const start = facing(0, cycle);
    assert.equal(facing(14, cycle), start, 'No turning before the step that prepares it');
    assert.ok(Math.abs(facing(15, cycle) - (start + madisonWindUp)) < 1e-9, 'Wound up to the right by the switch');
    let before = facing(15, cycle);
    for (let count = 15.05; count <= 16; count += 0.05) {
      const now = facing(count, cycle);
      assert.ok(now <= before, 'The turn only goes to the left'); before = now;
    }
    assert.ok(Math.abs(facing(0, cycle + 1) - (start - 270)) < 1e-9, 'Three quarters round');
    // Which is the wall that was on the right, as in the film.
    assert.ok(Math.abs(turned(start, facing(0, cycle + 1)) - 90) < 1e-9);
    at(0, cycle).dancers.forEach((d, i) => assert.ok(distance(d, itemAt(at(0, cycle + 1).dancers, i)) < 1e-9, 'The lines stay where they are'));
  }
  at(0, 0).dancers.forEach((d, i) => assert.ok(Math.abs(turned(d.angle, itemAt(at(0, 4).dancers, i).angle)) < 1e-9));
});

test('the free leg swings across before each change of direction, and the hips lead the wind-up', () => {
  const hips = (count: number) => itemAt(at(count).dancers, 0).hipAngle!;
  assert.ok(hips(3.45) > 25, 'Left leg swings to the right after the steps to the right');
  assert.ok(hips(7.45) < -25, 'Right leg swings to the left after the steps to the left');
  for (const count of [0, 1, 2, 5, 9, 10, 12, 13, 16]) assert.ok(Math.abs(hips(count)) < 1e-9, `quiet at ${count}`);
  const prep = itemAt(madisonBigTurnFrame(15 / 4).dancers, 0);
  assert.ok(prep.hipAngle! > 20 && prep.bodyLean!.x > 2, 'Wound up and leaning before the turn');
  assert.ok(Math.abs(itemAt(at(16).dancers, 0).bodyLean!.x) < 1e-9);
});

test('the feet alternate from the right; lifts and the tap take no weight', () => {
  // Positive weight is the right foot.
  const weight = (count: number) => itemAt(at(count).dancers, 0).weight!;
  const feet = 'RLR-LRL-RLR-L-RL';
  for (const [count, foot] of [...feet].entries()) {
    if (foot !== '-') assert.ok(weight(count + 0.5) * (foot === 'R' ? 1 : -1) > 0.9, `count ${count + 1} is on the ${foot}`);
    else assert.ok(weight(count + 0.5) * weight(count - 0.5) > 0.8, `count ${count + 1} keeps the weight where it was`);
  }
  const tap = (count: number) => itemAt(at(count).dancers, 0).stampRight!;
  assert.ok(tap(13.25) > 0.9, 'The right foot taps on count 14');
  for (const count of [0.25, 3.25, 12.25, 14.25, 15.25]) assert.equal(tap(count), 0);
  for (const count of [3.3, 7.3, 11.3]) assert.ok(itemAt(at(count).dancers, 0).sink! < -0.3, 'The free foot lifts on four, a small rise');
});

test('twelve dancers in three lines move as one and never touch', () => {
  for (let count = 0; count <= 16; count += 0.05) {
    const { dancers, hands } = at(count);
    assert.equal(dancers.length, 12); assert.equal(hands.length, 0);
    const first = itemAt(dancers, 0) as Dancer;
    assert.ok(dancers.every(d => d.angle === first.angle && d.weight === first.weight));
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++)
      assert.ok(distance(itemAt(dancers, i), itemAt(dancers, j)) > 60, `${i} and ${j} at ${count}`);
  }
});
