import test from 'node:test';
import assert from 'node:assert/strict';
import { gavotteFrame, lineCount, lineLength, radius, stepLength } from '../src/dances/gavotte.ts';

const frame = (count: number) => gavotteFrame((count % 32) / 8, Math.floor(count / 32));
const people = lineCount * lineLength;
/** Middle of the first line; `count` starts at 0. */
function middle(count: number) {
  const size = lineLength, line = frame(count).dancers.slice(0, size);
  const x = line.reduce((sum, d) => sum + d.x, 0) / size, y = line.reduce((sum, d) => sum + d.y, 0) / size;
  return { x, y, radius: Math.hypot(x, y) };
}
/** Metres travelled clockwise between two counts, along the line's circle. */
function along(from: number, to: number) {
  const a = middle(from), b = middle(to);
  return Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y) * radius / 60;
}
const inward = (from: number, to: number) => (middle(from).radius - middle(to).radius) / 60;

/** Speed along the room at a count, in metres a count. */
const speed = (count: number) => along(count - 0.1, count + 0.1) / 0.2;

/** Middle of the first line moving between two counts, in metres forward and left of where it faces. */
function own(from: number, to: number) {
  const a = middle(from), b = middle(to), angle = frame((from + to) / 2).dancers[0]!.angle * Math.PI / 180;
  const x = (b.x - a.x) / 60, y = (b.y - a.y) / 60;
  // An angle of 0 faces up the screen.
  return { forward: x * Math.sin(angle) - y * Math.cos(angle), left: -x * Math.cos(angle) - y * Math.sin(angle) };
}

test('a long sail, a rock straight back, a small step forward and a hang', () => {
  for (const start of [8, 16, 32]) {
    assert.ok(Math.abs(along(start, start + 8) - stepLength) < 0.03);
    assert.ok(Math.abs(inward(start, start + 8)) < 0.01, 'The line stays on its circle');
    const sail = [0.3, 0.8, 1.3].map(at => speed(start + at));
    assert.ok(speed(start) > sail[1]! * 0.75, 'Already sailing on 1');
    assert.ok(sail[0]! > sail[1]! && sail[1]! > sail[2]! && sail[2]! > sail[0]! * 0.8, 'Pushed once, then gliding');
    assert.ok(own(start + 1, start + 2).forward > own(start + 1, start + 2).left * 1.5, `Walking where they face`);
    const back = own(start + 3.6, start + 5.7), on = own(start + 5.7, start + 7);
    assert.ok(back.forward < -0.25 && back.forward > -0.5, `Back through 5 and 6: ${back.forward}`);
    assert.ok(Math.abs(back.left) < Math.abs(back.forward) / 2, 'Straight back, not sliding along the line');
    const first = own(start + 3.6, start + 4.65).forward / back.forward;
    assert.ok(first > 0.3 && first < 0.7, `One slow swing, not a shove: ${first}`);
    assert.ok(on.forward > 0.04 && on.forward < 0.3, `A little forward on 7: ${on.forward}`);
    assert.ok(Math.abs(speed(start + 7)) < 0.06, 'Almost still on 8');
  }
});

test('feet alternate left, right, left, hang, right, left, right, hang', () => {
  for (const [count, weight] of [[0.3, -1], [1.3, 1], [2.3, -1], [3.7, -1], [4.3, 1], [5.3, -1], [6.3, 1], [7.7, 1]] as const)
    assert.equal(frame(count).weight, weight);
});

test('lines stay joined and apart, leading end outside, everyone facing in', () => {
  let fastest = 0;
  for (let count = 0; count < 64; count += 0.05) {
    const state = frame(count), next = frame(count + 0.05);
    assert.equal(state.dancers.length, people);
    assert.equal(state.hands.length, people - lineCount);
    for (const hand of state.hands) {
      const [a, b] = hand.dancers.map(i => state.dancers[i]!);
      const reach = Math.hypot(a!.x - b!.x, a!.y - b!.y) / 60;
      assert.ok(reach > 0.48 && reach < 0.72, `Neighbours ${reach} m apart`);
    }
    // The leading, clockwise end comes first in each line.
    for (let i = 0; i < people; i += lineLength) {
      const first = state.dancers[i]!, last = state.dancers[i + lineLength - 1]!;
      assert.ok(Math.hypot(first.x, first.y) > Math.hypot(last.x, last.y));
      for (const d of state.dancers.slice(i + 1, i + lineLength - 1))
        assert.ok(Math.abs((last.x - first.x) * (d.y - first.y) - (last.y - first.y) * (d.x - first.x)) < 1e-6, 'Straight line');
    }
    state.dancers.forEach((d, i) => {
      for (const other of state.dancers.slice(i + 1)) assert.ok(Math.hypot(d.x - other.x, d.y - other.y) > 29, 'Bodies do not touch');
      assert.ok(Math.max(Math.abs(d.x), Math.abs(d.y)) + 14 < 200, 'Inside the floor');
      const angle = d.angle * Math.PI / 180;
      assert.ok(d.x * Math.sin(angle) - d.y * Math.cos(angle) < 0, 'Facing in');
      const e = next.dancers[i]!;
      fastest = Math.max(fastest, Math.hypot(d.x - e.x, d.y - e.y) / 60 / (0.05 * 60 / 96));
    });
  }
  assert.ok(fastest > 0.9 && fastest < 1.35, `A long glide, not a run: ${fastest.toFixed(2)} m/s`);
});

test('nobody jerks: speed changes stay as soft as in the films', () => {
  const step = 0.02, seconds = step * 60 / 96;
  let hardest = 0;
  for (let count = 8; count < 40; count += step) {
    const [a, b, c] = [frame(count - step), frame(count), frame(count + step)];
    b.dancers.forEach((d, i) => {
      const p = a.dancers[i]!, n = c.dancers[i]!;
      hardest = Math.max(hardest, Math.hypot(p.x + n.x - 2 * d.x, p.y + n.y - 2 * d.y) / 60 / seconds ** 2);
    });
  }
  assert.ok(hardest < 2.5, `${hardest.toFixed(2)} m/s²`);
});

test('steps and cycles join without a jump', () => {
  for (const end of [8, 16, 24, 32, 64]) {
    const before = frame(end - 1e-6), after = frame(end);
    before.dancers.forEach((d, i) => {
      const e = after.dancers[i]!;
      assert.ok(Math.hypot(d.x - e.x, d.y - e.y) < 1e-3 && Math.abs(d.angle - e.angle) < 1e-3);
      assert.ok(Math.abs(d.weight! - e.weight!) < 1e-3);
    });
  }
});

test('with the left foot forward on six, the line hardly goes back and gains more floor', () => {
  const at = (count: number, onward: boolean) => gavotteFrame((count % 32) / 8, Math.floor(count / 32), 5, onward).dancers[1]!;
  /** Speed ahead, where the dancer faces, in metres a count. */
  const ahead = (count: number, onward = true) => {
    const a = at(count - 0.05, onward), b = at(count + 0.05, onward), angle = at(count, onward).angle * Math.PI / 180;
    return ((b.x - a.x) * Math.sin(angle) - (b.y - a.y) * Math.cos(angle)) / 6;
  };
  for (const start of [8, 16, 32]) {
    for (let c = 0; c < 2; c += 0.1) assert.ok(Math.abs(ahead(start + c) - ahead(start + c, false)) < 0.05, 'Counts 1 to 3 are the same');
    for (let c = 3; c < 5.5; c += 0.1) assert.ok(ahead(start + c) > -0.08, 'Settles over the right foot instead of rocking back');
    assert.ok(ahead(start + 5.5) > 0.08 && ahead(start + 6) > 0.1, 'On again with the left and the right');
    assert.ok(Math.abs(ahead(start + 7)) < 0.05, 'Almost still on 8');
    assert.ok(Math.abs(Math.hypot(at(start, true).x, at(start, true).y) - Math.hypot(at(start + 8, true).x, at(start + 8, true).y)) < 0.5, 'The line stays on its circle');
  }
  for (let c = 0; c < 64; c += 0.02) {
    const a = at(c, true), b = at(c + 0.02, true);
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1.2, `No jump at ${c}`);
  }
});
