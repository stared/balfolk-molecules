import test from 'node:test';
import assert from 'node:assert/strict';
import { repasseadoFrame as frame } from '../src/dances/repasseado.ts';
import { itemAt } from '../src/utils/indexed.ts';
import type { Position } from '../src/model.ts';

const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y);
const turned = (from: number, to: number) => ((to - from + 540) % 360) - 180;
/** Angle around the centre, growing clockwise on screen. */
const around = (p: Position) => Math.atan2(p.y, p.x) * 180 / Math.PI;

test('nothing jumps: places, facing and hands flow through the dance and into its repeat', () => {
  const step = 0.002;
  for (let time = step; time <= 16; time += step) {
    const before = frame(time - step), after = time > 16 - step / 2 ? frame(0) : frame(time);
    after.dancers.forEach((d, i) => {
      const was = itemAt(before.dancers, i);
      assert.ok(distance(d, was) < 3, `place at ${time}`);
      assert.ok(Math.abs(turned(was.angle, d.angle)) < 12, `facing at ${time}`);
      for (const side of ['left', 'right'] as const) assert.ok(distance(d.arms![side], was.arms![side]) < 1.2, `${side} hand at ${time}`);
    });
  }
});

test('bodies never overlap', () => {
  for (let time = 0; time <= 16; time += 0.005) {
    const { dancers } = frame(time);
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++)
      assert.ok(distance(itemAt(dancers, i), itemAt(dancers, j)) > 30, `${i} and ${j} at ${time}`);
  }
});

test('three claps toward the centre open the dance', () => {
  for (const count of [0, 1, 2]) {
    for (const d of frame(count / 4).dancers) {
      assert.ok(d.arms!.right.x - d.arms!.left.x < 3 && d.arms!.right.y < -20, 'Own hands meet in front');
    }
    for (const d of frame((count + 0.8) / 4).dancers) assert.ok(d.arms!.right.x - d.arms!.left.x > 10, 'and part between claps');
  }
  const gap = (count: number) => itemAt(frame(count / 4).dancers, 0).arms!.right.x;
  assert.ok(gap(63.8) > gap(63.9) && gap(63.9) > gap(64));
  assert.equal(gap(64), gap(0));
  assert.ok(frame(3 / 4).dancers.every(d => d.arms!.right.x - d.arms!.left.x > 10), 'No fourth clap');
});

test('the ring turns twice anticlockwise, greeting partner and neighbour in turn', () => {
  let total = 0;
  for (let time = 1.005; time <= 8; time += 0.005)
    total += turned(around(frame(time - 0.005).dancers[0]!), around(frame(time).dancers[0]!));
  // Less the step toward the partner at the start and away at the end.
  assert.ok(Math.abs(total + 720) < 25);
  // A leader's partner is on their right, the next dancer anticlockwise.
  for (let bar = 1; bar < 8; bar++) {
    const { dancers } = frame(bar + 0.05);
    const leader = dancers[0]!, greeted = dancers[bar % 2 ? 1 : 3]!, other = dancers[bar % 2 ? 3 : 1]!;
    const toward = (to: Position) => Math.abs(turned(leader.angle, Math.atan2(to.x - leader.x, leader.y - to.y) * 180 / Math.PI));
    assert.ok(toward(greeted) < 10, `bar ${bar}: faces the dancer greeted`);
    assert.ok(toward(other) > 60);
    assert.ok(leader.arms!.right.x > 24 && leader.arms!.left.x < -24, 'Both arms out to the sides');
    assert.ok(leader.arms!.right.x > frame(bar + 0.5).dancers[0]!.arms!.right.x + 1, 'and flicking out on the snap');
  }
});

test('crossings swap neighbours and bring everyone home, leaders inside first', () => {
  const places = (time: number) => frame(time).dancers.map(d => ({ x: d.x, y: d.y }));
  const home = [0, 1, 2, 3].map(i => ({ x: 62 * Math.cos(Math.PI / 2 * (1 - i)), y: 62 * Math.sin(Math.PI / 2 * (1 - i)) }));
  for (const [bar, inside] of [[8, 'leader'], [10, 'follower'], [12, 'leader'], [14, 'follower']] as const) {
    const middle = frame(bar + 0.42).dancers;
    for (const d of middle) assert.equal(Math.hypot(d.x, d.y) < 50, d.role === inside, `bar ${bar}`);
    const after = places(bar + 1.5);
    // Away: each leader stands where the follower on their left stood.
    const expected = bar % 4 === 0 ? [home[3]!, home[2]!, home[1]!, home[0]!] : home;
    // Each stands by that place, a step toward their partner.
    after.forEach((p, i) => assert.ok(distance(p, itemAt(expected, i)) < 12));
    // On the spot, partners face each other with their arms up.
    const [leader, follower] = [frame(bar + 1.5).dancers[0]!, frame(bar + 1.5).dancers[1]!];
    assert.ok(Math.abs(turned(leader.angle, Math.atan2(follower.x - leader.x, leader.y - follower.y) * 180 / Math.PI)) < 10);
    assert.ok(leader.arms!.right.x > 24, 'Arms up on the spot');
    assert.ok(frame(bar + 0.42).dancers.every(d => d.arms!.right.x < 19), 'and down while crossing');
    assert.equal(frame(bar + 0.42).hands.length, 0, 'Nobody is held');
  }
});

test('crossing dancers roll the way they travel: moving left over the left shoulder, right over the right', () => {
  // Seen in both the Trad Mad Dublin and the JAM.PT film, for both roles.
  for (const bar of [8, 10, 12, 14]) for (let i = 0; i < 4; i++) {
    const start = itemAt(frame(bar).dancers, i), heading = Math.atan2(-start.x, start.y) * 180 / Math.PI;
    let turn = 0, sideways = 0;
    for (let time = bar + 0.005; time <= bar + 0.9; time += 0.005) {
      const was = itemAt(frame(time - 0.005).dancers, i), now = itemAt(frame(time).dancers, i);
      turn += turned(was.angle, now.angle);
      // Travel to the right of someone facing the centre from the starting place.
      sideways += (now.x - was.x) * Math.cos(heading * Math.PI / 180) + (now.y - was.y) * Math.sin(heading * Math.PI / 180);
    }
    assert.ok(Math.abs(sideways) > 40);
    assert.equal(Math.sign(turn), Math.sign(sideways), `bar ${bar}, dancer ${i}`);
    assert.ok(Math.abs(turn) > 240 && Math.abs(turn) < 420, `bar ${bar}, dancer ${i}: ${turn}`);
  }
});
