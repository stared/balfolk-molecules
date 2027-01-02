import test from 'node:test';
import assert from 'node:assert/strict';
import { type ChapelloiseWays, chapelloiseFrame, defaultPairCount, minPairCount, maxPairCount } from '../src/dances/chapelloise.ts';
const coupleCount = 4;
const frame = (time: number, cycle = 0) => chapelloiseFrame(time, cycle, coupleCount);
import { CircleLive } from '../src/engine/circle-live.ts';
import { dances } from '../src/dances/catalog.ts';
import { withOptions } from '../src/engine/options.ts';
import { itemAt } from '../src/utils/indexed.ts';
const distance = (a: {x:number;y:number}, b: {x:number;y:number}) => Math.hypot(a.x-b.x,a.y-b.y);

test('pair count controls formation, partner progression, and spacing', () => {
  assert.equal(defaultPairCount, 5);
  assert.equal(chapelloiseFrame(0).dancers.length, 10);
  for (let pairs = minPairCount; pairs <= maxPairCount; pairs++) {
    const seen = new Set<number>();
    for (let cycle = 0; cycle < pairs; cycle++) {
      const start = chapelloiseFrame(0, cycle, pairs);
      assert.equal(start.dancers.length, pairs * 2);
      seen.add(itemAt(start.hands, 0).dancers[0]);
      const next = chapelloiseFrame(0, cycle + 1, pairs);
      chapelloiseFrame(8, cycle, pairs).dancers.forEach((d, i) => assert.ok(distance(d, itemAt(next.dancers, i)) < 1e-8));
    }
    assert.equal(seen.size, pairs);
    for (let time = 0; time <= 8; time += 0.01) {
      const state = chapelloiseFrame(time, 0, pairs);
      state.dancers.forEach((d, i) => {
        for (let j = i + 1; j < state.dancers.length; j++) assert.ok(distance(d, itemAt(state.dancers, j)) > 28, `${pairs} pairs at ${time}`);
      });
    }
  }
  for (const invalid of [0, -1, 13, 8.5, NaN, Infinity]) assert.throws(() => chapelloiseFrame(0, 0, invalid), RangeError);
});

test('promenade alternates forward and backward travel, returning to its start', () => {
  for (const [time, sign] of [[0.5,1],[1.5,-1],[2.5,1],[3.5,-1]] as const) {
    const a=itemAt(frame(time).dancers,0), b=itemAt(frame(time+0.001).dancers,0);
    const angle=a.angle*Math.PI/180;
    const dot=(b.x-a.x)*Math.sin(angle)-(b.y-a.y)*Math.cos(angle);
    assert.ok(dot*sign>0);
  }
  // Return to the starting angle while already preparing the inward spring.
  frame(4).dancers.forEach((d,i)=>{
    const initial=itemAt(frame(0).dancers,i);
    assert.ok(Math.abs(Math.atan2(d.y,d.x)-Math.atan2(initial.y,initial.x))<1e-8);
    assert.ok(Math.abs(distance(d,initial)-5)<1e-8);
  });
});

test('partners exchange sides then the traveler joins the couple behind', () => {
  // Check the completed exchange before preparation for the next spring.
  assert.equal(Math.hypot(itemAt(frame(5.75).dancers,0).x,itemAt(frame(5.75).dancers,0).y),162);
  assert.equal(Math.hypot(itemAt(frame(5.75).dancers,1).x,itemAt(frame(5.75).dancers,1).y),108);
  const end=frame(8);
  assert.deepEqual(end.hands.filter(h=>h.reach===1).map(h=>h.dancers),[[2,1],[4,3],[6,5],[0,7]]);
  for(let cycle=0;cycle<coupleCount;cycle++) {
    frame(8,cycle).dancers.forEach((d,i)=> {
      const next=itemAt(frame(0,cycle+1).dancers,i);
      assert.ok(distance(d,next)<1e-8);
      assert.ok(Math.abs(Math.sin((d.angle-next.angle)*Math.PI/360))<1e-8);
      assert.equal(d.id,next.id);
    });
  }
  assert.equal(new Set(Array.from({length:coupleCount},(_,c)=>itemAt(frame(0,c).hands,0).dancers[0])).size,coupleCount);
});

test('phrases join continuously and paths keep dancers apart', () => {
  for(let t=1;t<8;t++)frame(t-1e-7).dancers.forEach((d,i)=>assert.ok(distance(d,itemAt(frame(t).dancers,i))<.001));
  for(let t=0;t<=8;t+=.005){
    const state=frame(t);
    assert.equal(state.dancers.length,8);
    state.dancers.forEach((d,i)=>{
      assert.ok([d.x,d.y,d.angle,d.weight].every(Number.isFinite));
      for(let j=i+1;j<8;j++) assert.ok(distance(d,itemAt(state.dancers,j))>28);
    });
    for(const hand of state.hands)assert.ok(hand.reach>=0&&hand.reach<=1);
  }
});

test('together-apart springs anticipate the beat and peak on ONE and THREE', () => {
  const radius=(count:number)=>{
    const d=itemAt(frame(count/4).dancers,0);
    return Math.hypot(d.x,d.y);
  };
  const speed=(count:number)=>Math.abs(radius(count+.001)-radius(count-.001));
  for(const beat of [16,18,24,26]) {
    assert.ok(speed(beat)>speed(beat-.25));
    assert.ok(speed(beat)>speed(beat+.25));
    assert.ok(speed(beat-.25)>0);
    assert.ok(Math.abs(radius(beat+.5)-radius(beat+1.4))<1e-8);
  }
});

test('walking strides stay even instead of easing across the whole passage', () => {
  for (const dancer of [0, 1]) {
    const strides = Array.from({length: 5}, (_, i) => distance(
      itemAt(frame((i+1)/4).dancers,dancer), itemAt(frame((i+2)/4).dancers,dancer),
    ));
    assert.ok(Math.max(...strides)-Math.min(...strides)<1e-8);
  }
});

test('polka uses half-count contacts and exchanges settle on the fourth count', () => {
  const leaderWeight = (count:number) => itemAt(frame(count/4).dancers,0).weight;
  assert.equal(leaderWeight(16.25),1);
  assert.equal(leaderWeight(16.95),-1);
  assert.equal(leaderWeight(17.8),1);
  assert.equal(leaderWeight(17.9),1);
  for(const start of [20,28]) {
    const settled=frame((start+3)/4);
    frame((start+(start===20?3.4:3.8))/4).dancers.forEach((d,i)=> {
      const previous=itemAt(settled.dancers,i);
      assert.ok(distance(d,previous)<1e-8);
      assert.equal(d.angle,previous.angle);
      assert.equal(d.sink,0);
    });
  }
});

test('walking rolls through support with gentle stride variation, without beatwise stops', () => {
  const at = (count: number) => itemAt(frame(count/4).dancers,0);
  // The body still crosses between supports mid-step instead of snapping to
  // the new side in the first 22% and remaining rigid for the rest of the count.
  assert.ok(Math.abs(at(1.35).weight!)<0.05);
  assert.ok(at(1.35).sink!>0.1);
  assert.equal(at(1.8).weight,1);
  assert.equal(at(1.8).sink,0);
  const speeds:number[]=[];
  for(let count=1;count<3;count+=.01) {
    const a=at(count),b=at(count+.001);
    speeds.push(distance(a,b)/.001);
    assert.ok(Math.abs(b.weight!-a.weight!)/.001<4.4);
    assert.ok(a.sink!>=0 && a.sink!<=.18);
  }
  const ratio=Math.max(...speeds)/Math.min(...speeds);
  assert.ok(ratio>1.7 && ratio<2.1,'Readable drive/coast without a sharp surge or constant-speed glide');
});

test('lowering and weight stay continuous through turns, settles and the cycle seam', () => {
  for(const count of [4,8,12,16,20,23,24,28,31,32]) {
    const before=frame((count-1e-6)/4);
    const after=count===32?frame(0,1):frame((count+1e-6)/4);
    before.dancers.forEach((d,i)=>{
      const next=itemAt(after.dancers,i);
      assert.ok(Math.abs(d.sink!-next.sink!)<1e-4);
      assert.ok(Math.abs(d.weight!-next.weight!)<1e-4);
    });
  }
});

test('roles stay with identities across side exchanges and changing partners', () => {
  for(let cycle=0;cycle<4;cycle++) for(const time of [0,5.5,6,7.5,8]) {
    frame(time,cycle).dancers.forEach((d,i)=>assert.equal(d.role,i%2?'follower':'leader'));
  }
  assert.ok(distance(itemAt(frame(7).dancers,0),itemAt(frame(8).dancers,0))>50,'Leader also travels toward the next partner');
});

const chapelloise = dances.find(d => d.id === 'chapelloise')!;
const onward = withOptions(chapelloise, new Map([['partner', 'run']]));

test('with the partner in front, the dance is the same until the follower runs on', () => {
  for (let pairs = 2; pairs <= maxPairCount; pairs++) {
    for (let time = 0; time < 7; time += 0.05) assert.deepEqual(onward.frame(time, 0, pairs), chapelloiseFrame(time, 0, pairs));
    const start = onward.frame(0, 0, pairs), end = onward.frame(8, 0, pairs), next = onward.frame(0, 1, pairs);
    end.dancers.forEach((d, i) => assert.ok(distance(d, itemAt(next.dancers, i)) < 1e-8));
    // The circle goes anticlockwise, so the leader in front stands one place less round.
    assert.deepEqual(next.hands.map(hand => hand.dancers), Array.from({ length: pairs }, (_, i) => [(i + pairs - 1) % pairs * 2, i * 2 + 1]));
    if (pairs > 2) for (let i = 0; i < pairs; i++) assert.ok(distance(itemAt(start.dancers, i * 2), itemAt(end.dancers, i * 2)) < 1e-8, 'Leaders end where they began');
    for (let time = 7; time <= 8; time += 0.005) {
      const { dancers } = onward.frame(time, 0, pairs);
      dancers.forEach((d, i) => dancers.slice(i + 1).forEach(other => assert.ok(distance(d, other) > 28, `${pairs} pairs at ${time}`)));
    }
  }
});

test('switching the change of partner and back keeps partners together, without a jump', () => {
  for (const time of [1.3, 5.2, 7.5]) {
    const live = new CircleLive(5), tick = 1000 / 60, versions = [onward, chapelloise];
    let cycle = 3, now = time;
    for (const version of [...versions, ...versions]) {
      const before = live.frame(now, cycle);
      live.become(version, cycle, now);
      const after = live.frame(now, cycle);
      for (const d of before.dancers) assert.ok(distance(d, after.dancers.find(({ id }) => id === d.id)!) < 1e-6, `${time}: ${d.id} jumps`);
      if (now < 7) assert.equal(live.moving, false, 'Nobody has to go anywhere before the change of partner');
      let last = after;
      for (let i = 0; i < 700; i++) {
        live.advance(tick); now += tick / 2500; if (now >= 8) { now -= 8; cycle++; }
        const state = live.frame(now, cycle), old = new Map(last.dancers.map(d => [d.id, d]));
        for (const d of state.dancers) assert.ok(distance(d, old.get(d.id)!) < 8, `${time}: ${d.id} jumps later`);
        last = state;
      }
    }
  }
});

test('each way to dance a part leaves the others alone, and nothing jumps', () => {
  const changes = ['back', 'run', 'turn', 'arm'] as const;
  for (const change of changes) for (const arch of [false, true]) for (const jump of [false, true]) {
    const ways = { change, arch, jump }, dance = (time: number, cycle = 0) => chapelloiseFrame(time, cycle, 5, ways);
    for (let time = 0.005; time <= 8; time += 0.005) {
      const before = dance(time - 0.005), now = dance(time), usual = chapelloiseFrame(time);
      now.dancers.forEach((d, i) => {
        const was = itemAt(before.dancers, i);
        assert.ok(distance(d, was) < 3, `${change} ${time}`);
        assert.ok(Math.abs((d.angle - was.angle + 540) % 360 - 180) < 12, `${change} ${time}: facing`);
        assert.ok(Math.abs(d.weight! - was.weight!) < 0.2, `${change} ${time}: weight`);
        assert.ok(Math.abs((d.elevation ?? 0) - (was.elevation ?? 0)) < 0.08);
        now.dancers.slice(i + 1).forEach(other => assert.ok(distance(d, other) > 28, `${change} ${time}`));
        if (time < 3.8) assert.equal(distance(d, itemAt(usual.dancers, i)), 0);
      });
      if (time > 5.05 && time < 5.5) assert.equal((now.hands[0]!.arch ?? 0) > 0, arch);
    }
    const end = dance(8), next = dance(0, 1);
    end.dancers.forEach((d, i) => { assert.ok(distance(d, itemAt(next.dancers, i)) < 1e-8); assert.ok(Math.abs(Math.sin((d.angle - itemAt(next.dancers, i).angle) * Math.PI / 360)) < 1e-8); });
  }
});

test('the jumps land together on the count, and hold', () => {
  const at = (count: number) => itemAt(chapelloiseFrame(count / 4, 0, 5, { jump: true }).dancers, 0);
  for (const landing of [16, 18, 24, 26]) {
    assert.ok(at(landing - 0.25).elevation! > 0.5);
    for (const after of [0, 0.5, 1, 1.4]) { assert.equal(at(landing + after).elevation, 0); assert.ok(Math.abs(at(landing + after).weight!) < 0.01); }
    assert.ok(distance(at(landing + 0.1), at(landing + 1.4)) < 0.01, 'Hold after the jump');
  }
});

test('followers turn only as far as in the films', () => {
  /** Degrees clockwise of the line of dance, followed without wrapping. */
  const turns = (ways: ChapelloiseWays, from: number, to: number) => {
    let total = 0, last: number | undefined;
    for (let count = from; count <= to; count += 0.02) {
      const d = itemAt(chapelloiseFrame(count / 4, 0, 5, ways).dancers, 1), facing = d.angle - Math.atan2(d.y, d.x) * 180 / Math.PI;
      if (last !== undefined) total += (facing - last + 540) % 360 - 180;
      last = facing;
    }
    return Math.round(total);
  };
  assert.equal(turns({}, 20, 24), -360, 'Arms low: a full turn to the left');
  assert.equal(turns({ arch: true }, 20, 24), 75, 'Under the arm: only to face the partner');
  for (const arch of [false, true]) {
    const from = arch ? 75 : 0;
    assert.equal(turns({ arch, change: 'back' }, 28, 32), 360 - from);
    assert.equal(turns({ arch, change: 'turn' }, 28, 32), 360 - from);
    for (const change of ['arm', 'run'] as const) assert.equal(turns({ arch, change }, 28, 32), 0 - from, 'No spin');
  }
});
