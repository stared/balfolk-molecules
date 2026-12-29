import test from 'node:test';
import assert from 'node:assert/strict';
import { balLimousineFrame, balLimousineDance, crossings, ringRadius, ringTravel } from '../src/dances/bal-limousine.ts';
import { CircleLive } from '../src/engine/circle-live.ts';
import { recordingsByDance } from '../src/music/recordings.ts';
import type { Dancer, LiveFrame } from '../src/model.ts';

const at = (count: number, cycle = 0, pairs = 5) => balLimousineFrame(count / 4, cycle, pairs);
const radius = (d: Dancer) => Math.hypot(d.x, d.y);
const gap = (a: Dancer, b: Dancer) => Math.hypot(a.x - b.x, a.y - b.y);
const turn = (a: number, b: number) => ((b - a) % 360 + 540) % 360 - 180;
/** The follower standing on a leader's right: nearest, anticlockwise. */
const onRight = (state: LiveFrame, leader: number) => {
  const from = state.dancers[leader * 2]!, angle = Math.atan2(from.y, from.x);
  return state.dancers.filter(d => d.role === 'follower').map(d => ({ d, back: (angle - Math.atan2(d.y, d.x) + 4 * Math.PI) % (2 * Math.PI) })).sort((a, b) => a.back - b.back)[0]!.d.id;
};
const smooth = (before: LiveFrame, after: LiveFrame, limit: number, label: string) => {
  const next = new Map(after.dancers.map(d => [d.id, d]));
  for (const d of before.dancers) {
    const other = next.get(d.id)!;
    assert.ok(gap(d, other) < limit, `${label}: ${d.id} jumps ${gap(d, other).toFixed(2)}`);
    assert.ok(Math.abs(turn(d.angle, other.angle)) < 8, `${label}: ${d.id} snaps round`);
  }
};

test('bal limousine moves without jumps, also between figures and cycles', () => {
  for (let count = 0; count < 64; count += 0.02) smooth(at(count), at(count + 0.02), 5, `count ${count.toFixed(2)}`);
  for (const pairs of [2, 3, 5, 12]) for (const cycle of [0, 1, 4]) {
    const end = at(64, cycle, pairs), start = at(0, cycle + 1, pairs);
    smooth(end, start, 1e-6, `seam, ${pairs} pairs`);
    for (const [i, d] of end.dancers.entries()) assert.ok(Math.abs(d.weight! - start.dancers[i]!.weight!) < 1e-9);
    const held = (s: LiveFrame) => s.hands.map(h => `${h.dancers.join('-')}:${h.reach.toFixed(3)}:${h.arch!.toFixed(3)}`).sort();
    assert.deepEqual(held(end), held(start));
  }
});
test('bodies keep clear of each other, up to a full ring of twelve pairs', () => {
  for (let pairs = 2; pairs <= 12; pairs++) for (let count = 0; count < 64; count += 0.05) {
    const { dancers } = at(count, 0, pairs);
    for (const [i, a] of dancers.entries()) for (const b of dancers.slice(i + 1)) assert.ok(gap(a, b) > 30, `${pairs} pairs, count ${count.toFixed(2)}: ${a.id}${b.id} ${gap(a, b).toFixed(1)}`);
  }
});
test('the ring goes to the dancers’ left, swelling on odd counts and never stopping', () => {
  const turned = (count: number) => { const d = at(count).dancers[0]!; return Math.atan2(d.y, d.x); };
  const speed = (count: number) => turn(turned(count - 0.02) * 180 / Math.PI, turned(count + 0.02) * 180 / Math.PI) / 0.04;
  // Tracked dancers coast at 15 to 34% of their fastest, on the first beat of
  // every other bar. Times are counted from zero.
  for (let count = 2; count < 30; count += 2) {
    const ratio = speed(count + 1) / speed(count);
    assert.ok(ratio > 0.15 && ratio < 0.34, `count ${count}: ${ratio.toFixed(2)}`);
    for (let step = 0; step < 2; step += 0.1) assert.ok(speed(count + step) > 0 && speed(count + step) <= speed(count) * 1.01);
  }
  for (let count = 33; count < 62; count++) assert.ok(Math.abs(turned(count) - turned(count + 0.5)) < 1e-9, 'leaders keep their place round the ring');
});
test('nobody freezes or lurches', () => {
  const step = 0.025, seconds = step * 0.8;
  for (const pairs of [3, 5, 8, 12]) {
    let still = 0, samples = 0;
    for (let count = 1; count < 63; count += step) {
      const [a, b, c] = [at(count - step, 1, pairs), at(count, 1, pairs), at(count + step, 1, pairs)].map(s => s.dancers) as [Dancer[], Dancer[], Dancer[]];
      for (const [i, d] of b.entries()) {
        const speed = gap(a[i]!, c[i]!) / 2 / seconds;
        const force = Math.hypot(a[i]!.x - 2 * d.x + c[i]!.x, a[i]!.y - 2 * d.y + c[i]!.y) / seconds ** 2;
        assert.ok(speed < 135, `${pairs} pairs, count ${count.toFixed(2)}: ${d.id} at ${speed.toFixed(0)}`);
        assert.ok(force < 400, `${pairs} pairs, count ${count.toFixed(2)}: ${d.id} pushed ${force.toFixed(0)}`);
        samples++; if (speed < 8) still++;
      }
    }
    assert.ok(still / samples < 0.12, `${pairs} pairs stand still ${(100 * still / samples).toFixed(0)}% of the time`);
  }
});
test('every crossing gives each leader the next follower', () => {
  const seen = [];
  for (let figure = 0; figure <= crossings; figure++) seen.push(onRight(at(32 + figure * 4 - (figure === 8 ? 0.5 : 0.45)), 0));
  // Followers move to their left, so leader A meets the one from the leader on A's right.
  assert.deepEqual(seen, ['B', 'J', 'H', 'F', 'D', 'B', 'J', 'H', 'F']);
  assert.equal(onRight(at(0, 1), 0), 'F');
});
test('leaders sway in and out; followers pass inside, clear of them', () => {
  // Metres from the ring at each half count, inside the spread of the single
  // tracked passes. Those films show three couples, so compare three.
  const leaders = [0.16, -0.15, -0.28, -0.05, 0.26, 0.48, 0.62, 0.51], followers = [0.28, 0.3, -0.13, -0.44, -0.27, 0.05];
  const ring = ringRadius(3), metres = (d: Dancer) => (radius(d) - ring) / 60;
  for (let figure = 1; figure < crossings - 1; figure++) {
    const start = 32 + figure * 4;
    leaders.forEach((film, i) => assert.ok(Math.abs(metres(at(start + i / 2, 0, 3).dancers[0]!) - film) < 0.12, `leader at ${i / 2}`));
    followers.forEach((film, i) => { const local = [0.75, 1.25, 2, 2.5, 3, 3.5][i]!; assert.ok(Math.abs(metres(at(start + local, 0, 3).dancers[1]!) - film) < 0.14, `follower at ${local}`); });
  }
  // A larger ring needs no deep dip: only enough room to pass the leader.
  for (const pairs of [5, 8, 12]) {
    const { dancers } = at(38.55, 0, pairs), follower = dancers[1]!;
    const nearest = Math.min(...dancers.filter(d => d.role === 'leader').map(d => gap(d, follower)));
    assert.ok(nearest > 40 && nearest < 55, `${pairs} pairs pass at ${nearest.toFixed(0)}`);
    assert.ok(radius(follower) > ringRadius(pairs) - 30, `${pairs} pairs stay near the ring`);
  }
});
test('partners look at each other as they pass, and followers turn round the leader', () => {
  // Filmed followers face the leader before and during the pass and stay
  // with them for about a bar after it.
  const bearing = (from: Dancer, to: Dancer) => Math.atan2(to.x - from.x, from.y - to.y) * 180 / Math.PI;
  for (const pairs of [3, 5, 8, 12]) for (const cycle of [0, 2]) for (let figure = 0; figure < crossings; figure++) {
    const state = (local: number) => at(32 + figure * 4 + local, cycle, pairs).dancers;
    const middle = state(2.4), follower = middle[1]!;
    const index = middle.findIndex(d => d.id === middle.filter(e => e.role === 'leader').sort((a, b) => gap(a, follower) - gap(b, follower))[0]!.id);
    for (let local = 1.4; local <= 3.2; local += 0.1) {
      const f = state(local)[1]!, l = state(local)[index]!, to = bearing(f, l), label = `${pairs} pairs, figure ${figure}, ${local.toFixed(1)}`;
      assert.ok(Math.abs(turn(f.angle, to)) < 50, `${label}: chest ${turn(f.angle, to).toFixed(0)}° off`);
      assert.ok(Math.abs(turn(f.angle + f.gazeAngle!, to)) < 5, `${label}: follower looks away`);
      if (local > 2.1) assert.ok(Math.abs(turn(l.angle + l.gazeAngle!, to + 180)) < 40, `${label}: leader looks away`);
    }
    const chest = Array.from({ length: 41 }, (_, i) => state(i / 10 - (i === 40 ? 1e-6 : 0))[1]!.angle);
    const turned = chest.slice(1).map((angle, i) => turn(chest[i]!, angle));
    assert.ok(turned.every(step => step < 8), 'turning left throughout, but for the way round the ring');
    // A whole turn to the left, less the angle gained round the ring. The first
    // and last crossing also leave and rejoin the ring.
    if (figure > 0 && figure < crossings - 1) assert.ok(Math.abs(turned.reduce((sum, step) => sum + step, 0) + 360 - 360 / pairs) < 1);
  }
});
test('followers cross at a dancing pace, whatever the size of the ring', () => {
  // Tracked followers mostly do 1 to 1.8 m/s in the crossing. An earlier
  // version ran at 2.3 because its rings were too large and dipped too deep.
  const step = 0.05;
  for (const pairs of [3, 5, 8, 12]) {
    const speeds = Array.from({ length: 80 }, (_, i) => gap(at(36 + (i - 0.5) * step, 0, pairs).dancers[1]!, at(36 + (i + 0.5) * step, 0, pairs).dancers[1]!) / 60 / (step * 0.8));
    assert.ok(Math.max(...speeds) < 1.85 && Math.max(...speeds) > 1.2, `${pairs} pairs: ${Math.max(...speeds).toFixed(2)} m/s`);
    assert.ok(Math.min(...speeds) > 0.08, `${pairs} pairs: ${Math.min(...speeds).toFixed(2)} m/s at the slowest`);
  }
});
test('followers dance left, then right, before they cross', () => {
  // Patrick Verhaeghe's remark: nobody waits here. Tracked followers are
  // furthest left just after the first beat and furthest right late in the
  // second bar, 0.1 to 0.5 m apart, and have mostly crossed after three bars.
  for (const pairs of [3, 5, 8, 12]) for (let figure = 1; figure < crossings; figure++) {
    const start = 32 + figure * 4, angleAt = (local: number) => { const d = at(start + local, 0, pairs).dancers[1]!; return Math.atan2(d.y, d.x) * 180 / Math.PI; };
    const from = angleAt(0), left = (local: number) => turn(from, angleAt(local)) * Math.PI / 180 * ringRadius(pairs) / 60;
    const locals = Array.from({ length: 36 }, (_, i) => i * 0.05), path = locals.map(left);
    const farLeft = locals[path.indexOf(Math.max(...path))]!, farRight = locals[path.indexOf(Math.min(...path))]!;
    assert.ok(farLeft <= 0.5, `${pairs} pairs: furthest left at ${farLeft}`);
    assert.ok(farRight >= 1.3 && farRight <= 1.9, `${pairs} pairs: furthest right at ${farRight}`);
    const rock = Math.max(...path) - Math.min(...path);
    assert.ok(rock > 0.2 && rock < 0.5, `${pairs} pairs: ${rock.toFixed(2)} m from side to side`);
    const slot = 2 * Math.PI / pairs * ringRadius(pairs) / 60, done = left(3) / slot;
    assert.ok(done > 0.65 && done < 0.95, `${pairs} pairs: ${done.toFixed(2)} of the crossing after three bars`);
  }
});
test('hands join the ring for the circle only', () => {
  assert.equal(at(10).hands.length, 10);
  assert.ok(at(10).hands.every(h => h.reach === 1));
  for (let count = 31.7; count < 63.2; count += 0.1) assert.ok(at(count).hands.every(h => h.reach === 0), `count ${count}`);
  // Only neighbours hold hands.
  for (const pairs of [3, 5, 12]) for (const count of [5, 63.95]) for (const hand of at(count, 2, pairs).hands) {
    const { dancers } = at(count, 2, pairs);
    const [a, b] = hand.dancers.map(i => dancers[i]!) as [Dancer, Dancer];
    const nearest = dancers.filter(d => d !== a).sort((c, d) => gap(a, c) - gap(a, d)).slice(0, 2);
    assert.ok(nearest.includes(b), `${pairs} pairs, count ${count}: ${a.id}${b.id}`);
  }
});
test('three steps to a count, starting on the left foot', () => {
  for (let step = 0; step < 192; step++) assert.equal(Math.sign(at((step + 0.5) / 3).dancers[0]!.weight!), step % 2 ? 1 : -1, `step ${step}`);
  assert.equal(balLimousineDance.contacts!.length, 12);
});
test('adding and removing pairs keeps everyone in place after several cycles', () => {
  for (const cycle of [0, 1, 3]) for (const action of ['add', 'remove'] as const) {
    const live = new CircleLive(5, balLimousineFrame, crossings, ringTravel);
    const before = live.frame(3.3, cycle);
    assert.ok(live.change(action, cycle, 3.3));
    smooth(before, live.frame(3.3, cycle), 1e-6, `${action}, cycle ${cycle}`);
    live.advance(5000);
    const now = live.frame(3.3, cycle);
    // The followers met so far stay with their leaders through the change.
    if (action === 'add') for (let leader = 0; leader < 5; leader++) assert.equal(onRight(now, leader), onRight(before, leader));
    smooth(live.frame(16, cycle), live.frame(0, cycle + 1), 1e-6, 'next cycle');
  }
});
test('three recordings, whole dances only', () => {
  const recordings = recordingsByDance['bal-limousine']!;
  assert.deepEqual(recordings.map(r => (r.beats.length - 1) / 64), [5, 5, 6]);
});
test('with the usual eight pairs everyone ends the cycle with their first partner', () => {
  assert.equal(balLimousineDance.pairs, 8);
  assert.equal(balLimousineDance.frame(0, 0).dancers.length, 16);
  for (let leader = 0; leader < 8; leader++) assert.equal(onRight(at(0, 1, 8), leader), onRight(at(0, 0, 8), leader));
});
