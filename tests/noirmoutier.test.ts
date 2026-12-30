import test from 'node:test';
import assert from 'node:assert/strict';
import { noirmoutierFrame as frame } from '../src/dances/noirmoutier.ts';

const lower = (beat: number) => frame(beat / 4).dancers[0]!;
test('Noirmoutier: opposite fronts travel together with a four-count phase offset', () => {
  for (let beat = 0; beat <= 32; beat += 0.125) {
    const state = frame(beat / 4);
    assert.equal(state.dancers.length, 10);
    assert.equal(state.hands.length, 8);
    const upper = state.dancers[5]!;
    const shifted = lower(beat + 4);
    assert.equal(upper.y, -shifted.y);
    assert.equal(upper.weight, shifted.weight);
    for (const [i, dancer] of state.dancers.entries()) {
      assert.ok(Math.abs(dancer.x) < 180 && Math.abs(dancer.y) < 180);
      for (const other of state.dancers.slice(i + 1))
        assert.ok(Math.hypot(dancer.x - other.x, dancer.y - other.y) > 28);
    }
  }
});
// Timed on three dancers in two films (Pacher and Wieser, Murzeau); see
// research/motion/noirmoutier-direction.md. These are facts about the dance.
const forward = (beat: number) => (72 - lower(beat).y) / 80;
test('Noirmoutier: the body turns back just after the third step, not on the next bar', () => {
  for (const start of [0, 8, 16, 24]) {
    const counts = Array.from({length: 161}, (_, i) => i * 0.05);
    const furthest = counts.reduce((a, b) => forward(start + b) > forward(start + a) ? b : a);
    assert.ok(furthest >= 2 && furthest <= 3, `furthest forward at ${furthest}`);
    // Every filmed cycle is on its way back by 4 and past halfway by 5.
    assert.ok(forward(start + 4) < 0.86 && forward(start + 5) < 0.5);
    const halfway = counts.find(c => c > furthest && forward(start + c) < 0.5)!;
    assert.ok(halfway > 4 && halfway < 5, `halfway back at ${halfway}`);
  }
});
test('Noirmoutier: left lands behind before 4, right on 6, and each released turn is a full left turn', () => {
  for (const [beat, weight] of [[0.4,-1],[0.9,1],[1.4,-1],[2.4,1],[3.4,1],[4,-1],[5.8,-1],[6.4,1],[7.8,1]])
    assert.equal(lower(beat!).weight, weight);
  for (const start of [16, 24]) {
    const turned = (count: number) => lower(start).angle - lower(start + count).angle;
    assert.equal(turned(2.5), 0);
    assert.ok(Math.abs(turned(4) - 90) < 25, 'side-on at 4');
    assert.ok(Math.abs(turned(4.8) - 180) < 25, 'back turned just before 5');
    assert.ok(turned(6.4) > 345, 'facing the front again by 6.4');
    assert.equal(turned(7.9), 360);
    for (let count = 3; count < 6.4; count += 0.1)
      assert.equal(frame((start + count) / 4).hands[0]!.reach, 0, 'hands free while turning');
  }
  for (let beat = 0; beat <= 16; beat += 0.5) assert.equal(lower(beat).angle, 0);
});
test('Noirmoutier: positions, facing, support and connections are continuous across cycles', () => {
  assert.deepEqual(frame(8,0),frame(0,1));
  const before=frame(8-1e-6),after=frame(0,1);
  before.dancers.forEach((d,i)=>{
    const next=after.dancers[i]!;
    assert.ok(Math.hypot(d.x-next.x,d.y-next.y)<0.001);
    assert.ok(Math.abs(d.angle-next.angle)<0.001);
  });
});

test('Noirmoutier: fronts have distinct colors', () => {
  const state=frame(0);
  assert.ok(state.dancers.slice(0,5).every(d=>d.front===0));
  assert.ok(state.dancers.slice(5).every(d=>d.front===1));
});

test('Noirmoutier: each front goes out and back once, and the fronts never collide or drift apart', () => {
  const speed=(beat:number)=>(forward(beat+.01)-forward(beat-.01))/.02;
  let changes=0, before=Math.sign(speed(8.5));
  for (let beat=8.5;beat<16.5;beat+=0.02) {
    const state=frame(beat/4), gap=state.dancers[0]!.y-state.dancers[5]!.y;
    assert.ok(gap>50 && gap<110);
    const now=Math.abs(speed(beat))<1e-3 ? before : Math.sign(speed(beat));
    if (now!==before) { changes++; before=now; }
  }
  assert.equal(changes,2);
});

// In all three filmed dancers the median change of depth from 5 to 6 is under a
// tenth of the path, after a stride back that covers more than half of it.
test('Noirmoutier: one brisk stride back, then the last three counts stay in place', () => {
  for (const start of [0, 8, 16, 24]) {
    assert.ok(forward(start + 3.5) - forward(start + 5) > 0.6);
    assert.ok(forward(start + 5) < 0.12);
    for (let count = 5.5; count < 7.3; count += 0.05)
      assert.ok(Math.abs(forward(start + count)) < 0.02, `still travelling at ${count}`);
  }
});
