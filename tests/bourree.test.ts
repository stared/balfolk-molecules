import { itemAt } from '../src/utils/indexed.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { frame } from '../src/dances/bourree.ts';
import type { Position } from '../src/model.ts';
import { rhythmAt, stepTravel, phraseTravel } from '../src/engine/rhythm.ts';

const distance = (a: Position, b: Position) => Math.hypot(a.x - b.x, a.y - b.y);

test('three alternating weight transfers followed by a sustained interval', () => {
  for (let step = 0; step < 4; step++) {
    const feet = [0.15, 0.4, 0.65].map(phase => rhythmAt((step + phase) / 4).left ? 'L' : 'R').join('');
    assert.equal(feet, step % 2 ? 'RLR' : 'LRL');
  }
  assert.equal(rhythmAt(0.75 / 4).weight, rhythmAt(0.93 / 4).weight);
  assert.ok(rhythmAt(0.99 / 4).weight>-1, 'Prepare the next support before its count');
  assert.ok(stepTravel(0.99) > stepTravel(0.75), 'Body keeps flowing while the support is sustained');
});

test('large and small steps join with continuous velocity', () => {
  const stops = [0, 0.46, 0.5, 0.96, 1] as const;
  const epsilon = 1e-6;
  for (const time of [0.25, 0.5, 0.75]) {
    const before = (phraseTravel(time, stops) - phraseTravel(time - epsilon, stops)) / epsilon;
    const after = (phraseTravel(time + epsilon, stops) - phraseTravel(time, stops)) / epsilon;
    assert.ok(Math.abs(before - after) < 0.0001);
    assert.ok(before > 0, 'No hard stop between steps');
  }
});

test('edge dancers meet with a small second step', () => {
  const edges = frame(4).dancers.map((d, i) => d.slot !== 1 && d.slot !== 4 ? i : -1).filter(i => i >= 0);
  for (const i of edges) {
    const a = itemAt(frame(4).dancers, i);
    const b = itemAt(frame(4.25).dancers, i);
    const c = itemAt(frame(4.5).dancers, i);
    assert.ok(distance(a, b) > 8 * distance(b, c));
  }
});

test('edge dancers turn to each other as they pass, then right to the next person', () => {
  const turned = (from: number, to: number) => ((to - from + 540) % 360) - 180;
  for (let cycle = 0; cycle < 3; cycle++) {
    const edges = frame(4, cycle).dancers.map((d, i) => d.slot !== 1 && d.slot !== 4 ? i : -1).filter(i => i >= 0);
    assert.equal(edges.length, 4);
    for (const i of edges) {
      let total = 0;
      for (let time = 4.002; time <= 8; time += 0.002) {
        const delta = turned(itemAt(frame(time - 0.002, cycle).dancers, i).angle, itemAt(frame(time, cycle).dancers, i).angle);
        const local = time % 1;
        if (local > 0.53 || local < 0.29) assert.ok(delta > -1e-6, 'Left only while meeting');
        assert.ok(Math.abs(delta) < 5, 'No jump in facing');
        total += delta;
      }
      // Four right turns bring each dancer home facing their own line again.
      assert.ok([360, 1080].some(expected => Math.abs(total - expected) < 0.01));
    }
  }
});

test('steps and repeated cycles preserve dancer positions without teleporting', () => {
  for (let cycle = 0; cycle < 3; cycle++) {
    frame(8, cycle).dancers.forEach((d, i) => assert.ok(distance(d, itemAt(frame(0, cycle + 1).dancers, i)) < 1e-7));
    for (let time = 0.25; time < 8; time += 0.25) {
      frame(time - 1e-7, cycle).dancers.forEach((d, i) => assert.ok(distance(d, itemAt(frame(time, cycle).dancers, i)) < 0.001));
    }
  }
});

test('every dancer occupies the middle once across three cycles', () => {
  for (let id = 0; id < 6; id++) {
    const positions = [0, 1, 2].map(cycle => itemAt(frame(4, cycle).dancers, id).slot);
    assert.equal(positions.filter(slot => slot === 1 || slot === 4).length, 1);
    assert.equal(new Set(positions).size, 3);
  }
});

test('hands release and reach continuously, including phrase and cycle boundaries', () => {
  const reaches = (time: number, cycle = 0) => new Map(frame(time, cycle).hands.map(hand => [
    [...hand.dancers].sort().join('-'), hand.reach,
  ]));
  assert.ok((reaches(0.2).get('0-1') ?? 0) > 0);
  assert.ok((reaches(0.2).get('0-1') ?? 0) < 1);
  assert.equal(reaches(0.25).get('0-1'), 0);
  assert.ok((reaches(0.48).get('0-5') ?? 0) > 0);
  assert.ok((reaches(0.48).get('0-5') ?? 0) < 1);
  assert.equal(reaches(0.6).get('0-5'), 1);
  for (let time = 0.001; time <= 8; time += 0.001) {
    const before = reaches(time - 0.001);
    const after = reaches(time);
    for (const key of new Set([...before.keys(), ...after.keys()])) {
      assert.ok(Math.abs((before.get(key) ?? 0) - (after.get(key) ?? 0)) < 0.015);
    }
  }
  assert.ok([...reaches(0, 1).values()].every(reach => reach === 0));
  assert.equal(reaches(8).size, 0);
});

test('passing paths keep bodies apart and handholds reference existing dancers', () => {
  for (let time = 0; time <= 8; time += 0.002) {
    const state = frame(time);
    for (let i = 0; i < 6; i++) {
      assert.ok([itemAt(state.dancers, i).x, itemAt(state.dancers, i).y, itemAt(state.dancers, i).angle].every(Number.isFinite));
      for (let j = i + 1; j < 6; j++) assert.ok(distance(itemAt(state.dancers, i), itemAt(state.dancers, j)) > 28);
    }
    for (const hand of state.hands) assert.ok(hand.dancers.every(i => i >= 0 && i < 6));
  }
});

test('line changes travel diagonally on both halves, meeting halfway across the new place',()=>{
  for(let cycle=0;cycle<3;cycle++)for(let phrase=0;phrase<4;phrase++) {
    const start=frame(phrase,cycle),finish=frame(phrase+1,cycle);
    for(let i=0;i<6;i++) {
      const a=itemAt(start.dancers,i),b=itemAt(finish.dancers,i);
      if(Math.abs(a.y-b.y)>1e-7)continue; // End dancers change lines around the outside.
      const first=itemAt(frame(phrase+0.25,cycle).dancers,i);
      const meeting=itemAt(frame(phrase+0.5,cycle).dancers,i);
      const retreat=itemAt(frame(phrase+0.75,cycle).dancers,i);
      assert.ok(Math.abs(first.x-a.x)>25,'First forward step already travels sideways');
      assert.ok(Math.abs(first.y-a.y)>30,'First step also approaches the other line');
      assert.ok(Math.abs(meeting.x-(a.x+b.x)/2)<1e-7,'Meet halfway between the old and new places');
      assert.ok(Math.abs(retreat.x-meeting.x)>25,'Retreat completes the lateral travel');
      assert.ok(Math.abs(retreat.y-meeting.y)>30,'Retreat simultaneously backs out');
      assert.equal(first.angle,a.angle);
      assert.equal(retreat.angle,a.angle);
    }
  }
});

test('line exchanges keep moving through every step instead of dwelling after large steps',()=>{
  for(let cycle=0;cycle<3;cycle++)for(let phrase=0;phrase<4;phrase++) {
    for(let t=0.005;t<1;t+=0.005) {
      const before=frame(phrase+t-0.001,cycle),after=frame(phrase+t,cycle);
      before.dancers.forEach((d,i)=>assert.ok(distance(d,itemAt(after.dancers,i))/0.001>90,'No near-stationary interval anywhere in the exchange'));
    }
    const before=frame(phrase,cycle),after=frame(phrase+1,cycle);
    before.dancers.forEach((d,i)=>{
      if(Math.abs(d.y-itemAt(after.dancers,i).y)>1e-7)return;
      const first=itemAt(frame(phrase+0.25,cycle).dancers,i),second=itemAt(frame(phrase+0.5,cycle).dancers,i);
      assert.ok(Math.abs(distance(d,first)-distance(first,second))<1e-7,'Both forward steps share the travel equally');
    });
  }
});

test('middle dancers turn left, facing each other, and back out to their own right', () => {
  for (const stay of [false, true]) for (let cycle = 0; cycle < 3; cycle++) for (let step = 0; step < 4; step++) {
    const at = (t: number) => frame(4 + step + t, cycle, stay).dancers.filter(d => d.slot === 1 || d.slot === 4);
    at(0).forEach((d, i) => {
      const end = itemAt(at(0.999999), i), a = d.angle * Math.PI / 180;
      assert.ok((end.x - d.x) * Math.cos(a) + (end.y - d.y) * Math.sin(a) > 100, 'To their own right');
      assert.ok(Math.abs(((end.angle - d.angle + 540) % 360) - 180 + 90) < 0.01, 'A quarter turn left');
      for (let t = 0.05; t < 1; t += 0.05) {
        const pose = itemAt(at(t), i), face = pose.angle * Math.PI / 180;
        assert.ok(Math.abs(-pose.x * Math.sin(face) + pose.y * Math.cos(face) - Math.hypot(pose.x, pose.y)) < 1e-6, 'Always facing the other');
      }
    });
  }
});

test('staying in their own lines, people go forward and back, and every cycle is the same', () => {
  for (let time = 0; time <= 8; time += 0.005) {
    const { dancers } = frame(time, 2, true);
    dancers.forEach((d, i) => {
      if (time < 4) assert.ok(d.x === itemAt(frame(0, 0, true).dancers, i).x && d.angle === (i < 3 ? 180 : 0));
      assert.ok(distance(d, itemAt(frame(time, 0, true).dancers, i)) < 1e-9);
      dancers.slice(i + 1).forEach(other => assert.ok(distance(d, other) > 28, `Bodies apart at ${time}`));
    });
  }
  frame(4 - 1e-7, 0, true).dancers.forEach((d, i) => assert.ok(distance(d, itemAt(frame(4, 0, true).dancers, i)) < 0.001));
  frame(8, 0, true).dancers.forEach((d, i) => assert.ok(distance(d, itemAt(frame(0, 1, true).dancers, i)) < 1e-7));
});
