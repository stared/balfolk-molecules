import test from 'node:test';
import assert from 'node:assert/strict';
import { Trails, trailDisc, trailLength, longestTrail } from '../src/engine/trails.ts';

const trailPhrases = 0.8;
const walker = (x: number) => [{ id: 'A', x, y: 0, follower: false }];

test('a trail widens and darkens toward the dancer and reaches back most of a phrase', () => {
  const trails = new Trails();
  trails.length = trailPhrases;
  for (let time = 0; time <= 2; time += 0.01) trails.record(time, walker(time * 100));
  const discs = trails.discs();
  assert.ok(discs.length > 20 && discs.length < 30, 'About one disc per three floor units');
  assert.ok(Math.abs(discs[0]!.x - (2 - trailPhrases) * 100) < 4);
  assert.ok(Math.abs(discs.at(-1)!.x - 200) < 4);
  discs.slice(1).forEach((disc, i) => assert.ok(disc.radius > discs[i]!.radius));
  assert.ok(discs.at(-1)!.opacity > 3 * discs[0]!.opacity);
});

test('speed does not change the tint, and standing still fades the trail away', () => {
  const slow = trailDisc(0.5, 1), fast = trailDisc(0.5, 4);
  // Four slow discs laid over each other cover as much as one fast disc.
  assert.ok(Math.abs((1 - slow.opacity) ** 4 - (1 - fast.opacity)) < 1e-12);
  const trails = new Trails();
  trails.length = trailPhrases;
  for (let time = 0; time <= 1; time += 0.01) trails.record(time, walker(time * 100));
  for (let time = 1; time <= 1 + trailPhrases + 0.02; time += 0.01) trails.record(time, walker(100));
  assert.equal(trails.discs().length, 0);
});

test('a big step leaves no gap, and a seek starts the trails afresh', () => {
  const trails = new Trails();
  trails.length = trailPhrases;
  trails.record(0, walker(0));
  trails.record(0.1, walker(30));
  const xs = trails.discs().map(disc => disc.x);
  assert.ok(xs.length >= 10);
  xs.slice(1).forEach((x, i) => assert.ok(Math.abs(x - xs[i]! - 3) < 1e-9));
  trails.record(3, walker(40));
  assert.equal(trails.discs().length, 1);
  trails.record(1, walker(40));
  assert.equal(trails.discs().length, 1);
});

test('dancers who leave the floor take their trails with them', () => {
  const trails = new Trails();
  trails.length = trailPhrases;
  for (let time = 0; time <= 0.5; time += 0.01) trails.record(time, [...walker(time * 100), { id: 'B', x: 0, y: time * 100, follower: true }]);
  assert.ok(trails.discs().some(disc => disc.follower));
  trails.record(0.51, walker(51));
  assert.ok(trails.discs().every(disc => !disc.follower));
});

test('the slider starts at no trail and spends most of its travel on short ones', () => {
  assert.equal(trailLength(0), 0);
  assert.equal(trailLength(0.5), longestTrail / 4);
  assert.equal(trailLength(1), longestTrail);
  const trails = new Trails();
  for (let time = 0; time <= 1; time += 0.01) trails.record(time, walker(time * 100));
  assert.equal(trails.discs().length, 0);
  trails.length = 0.5;
  for (let time = 1; time <= 2; time += 0.01) trails.record(time, walker(time * 100));
  const short = trails.discs().length;
  trails.length = 1;
  for (let time = 2; time <= 4; time += 0.01) trails.record(time, walker(time * 100));
  assert.ok(Math.abs(trails.discs().length - 2 * short) <= 2);
});
