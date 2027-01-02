import test from 'node:test';
import assert from 'node:assert/strict';
import { CircleLive } from '../src/engine/circle-live.ts';
import { stage } from '../src/engine/regrouping.ts';

const outside = (d: { x: number; y: number }) => Math.abs(d.x) > stage.x + 14 || Math.abs(d.y) > stage.y + 14;
const poses = (live: CircleLive, time = 5.5, cycle = 2) =>
  new Map(live.frame(time, cycle).dancers.map(d => [d.id, d]));

test('repeated additions take effect immediately without moving existing people abruptly', () => {
  const live = new CircleLive(8);
  for (let count = 9; count <= 12; count++) {
    const before = poses(live);
    assert.ok(live.change('add', 2, 5.5));
    assert.equal(live.count, count);
    const after = poses(live);
    for (const [id, dancer] of before) {
      if (outside(dancer)) continue; // may still choose another way in
      const now = after.get(id)!;
      assert.ok(Math.hypot(now.x - dancer.x, now.y - dancer.y) < 1e-6);
      assert.ok(Math.abs(((now.angle - dancer.angle) % 360 + 540) % 360 - 180) < 1e-6);
    }
    live.advance(400);
  }
  assert.equal(live.change('add', 2, 5.5), false);
  live.advance(3200);
  assert.equal(live.frame(5.5, 2).dancers.length, 24);
  assert.equal(live.moving, false);
});

test('remove and add can interrupt each other; departures retain their identities until out of sight', () => {
  const live = new CircleLive(8);
  const original = poses(live);
  live.change('remove', 2, 5.5);
  live.advance(600);
  const before = poses(live);
  assert.ok(live.change('add', 2, 5.5));
  const after = poses(live);
  for (const [id, dancer] of before) assert.ok(Math.hypot(after.get(id)!.x - dancer.x, after.get(id)!.y - dancer.y) < 1e-6);
  live.advance(3199);
  const ending = poses(live);
  live.advance(1);
  const complete = poses(live);
  assert.equal(complete.size, 16);
  for (const id of original.keys()) {
    if (!complete.has(id)) {
      const dancer = ending.get(id);
      assert.ok(!dancer || outside(dancer));
    }
  }
});

test('empty ring accepts arrivals and a single pair waits for company', () => {
  const live = new CircleLive(0);
  assert.equal(live.change('remove', 0), false);
  assert.ok(live.change('add', 0, 3));
  assert.ok(live.frame(3, 0).dancers.every(outside));
  live.advance(3200);
  assert.equal(live.frame(3, 0).dancers.length, 2);
  assert.deepEqual(live.frame(3, 0).dancers, live.frame(7, 4).dancers);
  assert.ok(live.change('add', 4, 7));
  live.advance(3200);
  assert.equal(live.frame(7, 4).dancers.length, 4);
});

test('transitions end continuously at the active dance phase, including cycle boundaries', () => {
  for (const action of ['add', 'remove'] as const) for (const time of [0, 4.5, 5.5, 7.9]) {
    const live = new CircleLive(8);
    live.change(action, 2, time);
    live.advance(3199.99);
    const before = poses(live, 0.2, 3);
    live.advance(0.01);
    for (const [id, dancer] of poses(live, 0.2, 3)) {
      const previous = before.get(id);
      assert.ok(previous && Math.hypot(dancer.x-previous.x, dancer.y-previous.y) < 0.001);
    }
    for (const hand of live.frame(0.2, 3).hands) {
      assert.ok(hand.dancers.every(index => index >= 0 && index < live.count*2));
    }
  }
});

test('a couple who swing together stay together when the circle changes size', async () => {
  const { dances } = await import('../src/dances/catalog.ts');
  const cercle = dances.find(d => d.id === 'cercle')!;
  for (const action of ['add', 'remove'] as const) for (const cycle of [0, 3]) {
    const live = new CircleLive(6, cercle.frame, cercle.progression, cercle.cycleTurn), time = 10;
    const mates = () => {
      const { dancers } = live.frame(time, cycle);
      return new Map(dancers.filter(d => d.role === 'leader').map(leader => [leader.id, dancers.filter(d => d.role === 'follower')
        .reduce((a, b) => Math.hypot(a.x - leader.x, a.y - leader.y) < Math.hypot(b.x - leader.x, b.y - leader.y) ? a : b).id]));
    };
    const before = mates();
    live.change(action, cycle, time);
    live.advance(5000);
    const after = mates();
    for (const [leader, follower] of before) if (after.has(leader)) assert.equal(after.get(leader), follower);
  }
});
