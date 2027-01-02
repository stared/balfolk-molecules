import {stage} from '../src/engine/regrouping.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { cercleFrame as frame } from '../src/dances/cercle.ts';
import { handPaths } from '../src/ui/hand-paths.ts';
import { CircleLive } from '../src/engine/circle-live.ts';
import { itemAt } from '../src/utils/indexed.ts';
import type { Dancer } from '../src/model.ts';
const distance=(a:Dancer,b:Dancer)=>Math.hypot(a.x-b.x,a.y-b.y);
const radius=(d:Dancer)=>Math.hypot(d.x,d.y);
const angleDistance=(a:number,b:number)=>Math.abs(((a-b)%360+540)%360-180);
const handMap=(time:number,cycle:number,pairs:number)=>new Map(frame(time,cycle,pairs).hands.map(h=>[h.dancers.join(':'),h.reach]));

test('64 counts: everyone twice, followers, leaders, swing and promenade',()=>{
  const start=frame(0).dancers;
  for(const t of [1,3])assert.ok(frame(t).dancers.every(d=>Math.abs(radius(d)-115)<1e-8));
  for(const t of [2,4,6])frame(t).dancers.forEach((d,i)=>assert.ok(distance(d,itemAt(start,i))<1e-8));
  frame(5).dancers.forEach(d=>assert.ok(Math.abs(radius(d)-(d.role==='follower'?115:170))<1e-8));
  frame(7).dancers.forEach((d,i)=>{
    assert.ok(Math.abs(radius(d)-(d.role==='leader'?115:170))<1e-8);
    assert.ok(Math.abs(angleDistance(d.angle,itemAt(start,i).angle)-(d.role==='leader'?180:0))<1e-8);
  });
  for(const [time,section] of [[0,0],[4,1],[8,2],[12,3],[16,3]] as const)assert.equal(frame(time).section,section);
});

test('swing partners face each other and share a stationary center; promenade travels anticlockwise',()=>{
  for(let time=8;time<12;time+=0.1){
    const state=frame(time),leader=itemAt(state.dancers,0),partner=itemAt(state.dancers,3);
    const reference=frame(8),a=itemAt(reference.dancers,0),b=itemAt(reference.dancers,3);
    assert.ok(Math.abs(leader.x+partner.x-a.x-b.x)<1e-8);
    assert.ok(Math.abs(leader.y+partner.y-a.y-b.y)<1e-8);
    assert.ok(Math.abs(distance(leader,partner)-44)<1e-8);
    assert.ok(Math.abs(angleDistance(leader.angle,partner.angle)-180)<1e-8);
    assert.ok(leader.weight!==undefined && leader.weight>=0.7,'Right support persists during the swing');
  }
  const a=itemAt(frame(13).dancers,0),b=itemAt(frame(13.1).dancers,0);
  assert.ok(a.x*b.y-a.y*b.x<0);
});

test('every leader meets every follower, and reopening preserves identities, facing and hand connections',()=>{
  for(let pairs=2;pairs<=12;pairs++) {
    const partners=new Set<number>();
    for(let cycle=0;cycle<pairs;cycle++) {
      const swing=frame(9,cycle,pairs).hands.find(h=>h.dancers[0]===0 && h.reach>0.99);
      assert.ok(swing);partners.add(swing.dancers[1]);
      const next=frame(0,cycle+1,pairs);
      frame(16,cycle,pairs).dancers.forEach((d,i)=>{
        const target=itemAt(next.dancers,i);
        assert.equal(d.id,target.id);
        assert.ok(distance(d,target)<1e-8);
        assert.ok(angleDistance(d.angle,target.angle)<1e-8);
      });
      const end=handMap(16,cycle,pairs),start=handMap(0,cycle+1,pairs);
      for(const key of new Set([...end.keys(),...start.keys()]))assert.equal(end.get(key)??0,start.get(key)??0);
    }
    assert.equal(partners.size,pairs);
  }
});

test('body paths, facing, and reaching join continuously and keep space at all supported densities',()=>{
  for(let pairs=2;pairs<=12;pairs++) {
    for(let time=0;time<=16;time+=0.01) {
      const {dancers,hands}=frame(time,0,pairs);
      dancers.forEach((d,i)=>{
        assert.ok([d.x,d.y,d.angle,d.weight].every(Number.isFinite));
        for(let j=i+1;j<dancers.length;j++)assert.ok(distance(d,itemAt(dancers,j))>28,`${pairs} pairs at ${time}`);
      });
      assert.ok(hands.every(h=>h.reach>=0 && h.reach<=1 && h.dancers.every(i=>i>=0&&i<dancers.length)));
    }
    for(let t=1;t<=16;t++) {
      const before=frame(t-1e-7,0,pairs),after=frame(t,0,pairs);
      before.dancers.forEach((d,i)=>{
        assert.ok(distance(d,itemAt(after.dancers,i))<0.001);
        assert.ok(angleDistance(d.angle,itemAt(after.dancers,i).angle)<0.001);
      });
      const a=handMap(t-1e-7,0,pairs),b=handMap(t,0,pairs);
      for(const key of new Set([...a.keys(),...b.keys()]))assert.ok(Math.abs((a.get(key)??0)-(b.get(key)??0))<0.001);
    }
  }
});

test('live Cercle supports repeated additions during later-cycle swings without resetting people',()=>{
  const live=new CircleLive(5,frame,-1);
  for(const action of ['add','add','remove'] as const) {
    const before=live.frame(10,3);
    assert.ok(live.change(action,3,10));
    const after=new Map(live.frame(10,3).dancers.map(d=>[d.id,d]));
    for(const d of before.dancers){const next=after.get(d.id);assert.ok(next && (Math.abs(d.x)>stage.x+14 || Math.abs(d.y)>stage.y+14 || distance(d,next)<1e-8));}
    assert.equal(live.frame(10,3).section,2);
    live.advance(500);
  }
  live.advance(3200);
  assert.equal(live.frame(14,3).dancers.length,12);
  assert.equal(live.frame(14,3).section,3);
});

test('promenade drives each walking step and swing pushes every other count',()=>{
  const speed=(count:number,swing=false)=>{
    const a=frame(count/4).dancers[0]!,b=frame((count+.001)/4).dancers[0]!;
    if(!swing)return Math.abs(Math.atan2(a.x*b.y-a.y*b.x,a.x*b.x+a.y*b.y))/.001;
    return Math.abs(b.angle-a.angle)/.001;
  };
  for(const count of [49,52,57,60]) {
    assert.ok(speed(count)>speed(count+.5)*2.3,'Walking drive peaks on the count');
    assert.ok(speed(count)>0,'Keep momentum at the contact');
  }
  for(const count of [34,38,42]) {
    assert.ok(speed(count,true)>speed(count+1,true)*1.7,'A swing pushes on every other count');
    assert.ok(speed(count+1,true)>0);
  }
});

test('the swing is held shoulder and waist, right sides together, and only during the swing', () => {
  for (const time of [8.5, 10, 11.5]) {
    const state = frame(time, 0, 5), holds = state.hands.filter(hand => hand.swing);
    assert.equal(holds.length, 5);
    assert.ok(state.hands.every(hand => hand.swing || hand.reach === 0), 'No other connection while swinging');
    for (const hold of holds) {
      assert.equal(hold.reach, 1);
      const [a, b] = hold.dancers.map(i => state.dancers[i]!) as [Dancer, Dancer];
      // The partner is ahead and to the right: about 45 degrees right of the facing.
      for (const [d, partner] of [[a, b], [b, a]] as const) {
        const bearing = Math.atan2(partner.x - d.x, d.y - partner.y) * 180 / Math.PI;
        assert.ok(Math.abs(((bearing - d.angle + 540) % 360) - 180 - 45) < 1);
      }
    }
  }
  for (const time of [0, 3, 6, 7.4, 12.2, 14, 15.9]) assert.ok(frame(time, 0, 5).hands.every(hand => !hand.swing), `time ${time}`);
});

test('the promenade is walked arm behind the back and hand on the shoulder, then opens into the ring', () => {
  const end = (path: string) => { const n = path.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g)!.map(Number); assert.equal(n.length, 6); return [n[4]!, n[5]!] as const; };
  // A point in a dancer's own axes: right and forward of the body's centre.
  const seen = (d: Dancer, [x, y]: readonly [number, number]) => {
    const a = d.angle * Math.PI / 180, dx = x - d.x, dy = y - d.y;
    return { right: dx * Math.cos(a) + dy * Math.sin(a), forward: dx * Math.sin(a) - dy * Math.cos(a) };
  };
  for (const time of [12.5, 14, 15.4]) {
    const state = frame(time, 0, 5), holds = state.hands.filter(hand => hand.promenade);
    assert.equal(holds.length, 5);
    for (const hold of holds) {
      assert.equal(hold.reach, 1); assert.equal(hold.promenade, 1);
      const [leader, follower] = hold.dancers.map(i => state.dancers[i]!) as [Dancer, Dancer];
      assert.ok(seen(leader, [follower.x, follower.y]).right > 40, 'The follower walks on the leader\'s right');
      const [onBack, onShoulder] = handPaths(leader, follower, hold).map(end) as [readonly [number, number], readonly [number, number]];
      // His hand is behind her, past the middle of her back.
      const back = seen(follower, onBack);
      assert.ok(back.forward < -10 && back.right > 0 && Math.hypot(back.right, back.forward) < 16);
      // Her hand is on the back of his right shoulder.
      const shoulder = seen(leader, onShoulder);
      assert.ok(shoulder.forward < -5 && shoulder.right > 5 && Math.hypot(shoulder.right, shoulder.forward) < 14);
    }
  }
  for (const time of [0, 3, 7.4, 10, 12]) assert.ok(frame(time, 0, 5).hands.every(hand => !hand.promenade), `time ${time}`);
  // Opening: the arms move without a jump into the plain hold of the next cycle.
  const drawn = (time: number, cycle: number) => { const s = frame(time, cycle, 5), h = s.hands.find(hand => hand.dancers[0] === 0 && hand.reach === 1)!; return handPaths(s.dancers[h.dancers[0]]!, s.dancers[h.dancers[1]]!, h).flatMap(p => [...end(p)]); };
  let before = drawn(15.4, 0);
  for (let time = 15.41; time < 16; time += 0.01) {
    const now = drawn(time, 0);
    now.forEach((n, i) => assert.ok(Math.abs(n - before[i]!) < 4, `time ${time}`));
    before = now;
  }
  drawn(0, 1).forEach((n, i) => assert.ok(Math.abs(n - before[i]!) < 4, 'into the next cycle'));
  assert.ok(frame(16, 0, 5).hands.every(hand => !hand.promenade) && frame(0, 1, 5).hands.every(hand => !hand.promenade));
});

test('the chain leads round both neighbours to the dancer met first, and everything else stays', () => {
  const near=(a:Dancer,b:Dancer)=>Math.hypot(a.x-b.x,a.y-b.y);
  for(let pairs=3;pairs<=12;pairs++) {
    const at=(count:number,cycle=0)=>frame(count/4,cycle,pairs,{middle:'chain'}), mod=(n:number)=>(n+pairs)%pairs;
    for(let count=0;count<=16;count++) at(count).dancers.forEach((d,i)=>assert.ok(near(d,frame(count/4,0,pairs).dancers[i]!)<1e-8));
    // Partner, next, partner, the other side, partner (palms), then the swing.
    for(const [count,follower] of [[17.5,0],[21.15,-1],[25,0],[29.1,1],[32.3,0],[35,-1]] as const) {
      const {dancers,hands}=at(count),leader=dancers[0]!,other=mod(follower)*2+1;
      dancers.forEach((d,i)=>{ if(i!==0&&i!==other)assert.ok(near(leader,d)>near(leader,dancers[other]!),`${pairs} pairs, count ${count}`); });
      assert.ok(hands.some(h=>h.dancers[0]===0&&h.dancers[1]===other&&h.reach>0.9),`${pairs} pairs, count ${count}: hands`);
    }
    for(let cycle=0;cycle<2;cycle++) {
      let before=at(0,cycle);
      for(let count=0;count<=64;count+=0.05) {
        const now=at(count,cycle);
        now.dancers.forEach((d,i)=>{
          assert.ok(angleDistance(d.angle,before.dancers[i]!.angle)<14);
          for(let j=i+1;j<now.dancers.length;j++)assert.ok(near(d,now.dancers[j]!)>28,`${pairs} pairs at ${count}`);
        });
        before=now;
      }
      const next=at(0,cycle+1);
      at(64,cycle).dancers.forEach((d,i)=>{assert.ok(near(d,next.dancers[i]!)<1e-8);assert.ok(angleDistance(d.angle,next.dancers[i]!.angle)<1e-6);});
    }
  }
});

test('under the arm the follower turns three quarters right into the circle', () => {
  const at=(count:number)=>frame(count/4,0,5,{underarm:true}).dancers, usual=frame(16).dancers;
  let turned=0,last=at(60)[3]!.angle;
  for(let count=60;count<=64;count+=0.05){const now=at(count)[3]!.angle;turned+=((now-last)%360+540)%360-180;last=now;}
  assert.ok(turned>200&&turned<270);
  at(64).forEach((d,i)=>{assert.ok(distance(d,usual[i]!)<1e-8);assert.ok(angleDistance(d.angle,usual[i]!.angle)<1e-6);});
});

test('only leaders clap, on each count while followers are in', () => {
  for(let time=0.02;time<16;time+=0.05)frame(time,0,5,{middle:'clap'}).dancers.forEach(d=>assert.equal(!!d.arms,d.role==='leader'&&time>4&&time<6));
  const gap=(count:number)=>{const {left,right}=frame(count/4,0,5,{middle:'clap'}).dancers[0]!.arms!;return right.x-left.x;};
  for(const count of [17,18,20,23]){assert.ok(gap(count)<7);assert.ok(gap(count+.5)>15||count===23);}
});
