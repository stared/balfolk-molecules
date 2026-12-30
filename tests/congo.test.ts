import test from 'node:test';
import assert from 'node:assert/strict';
import { congoDance, congoFrame, congoVariantFrame } from '../src/dances/congo.ts';

test('Congo stays within a compact walking scale without late sprints or spin bursts',()=>{
  // At 120 BPM each four-count step lasts two seconds; body diameter is 28.
  const dt=0.001;
  for(let t=0;t<16-dt;t+=dt) {
    const a=congoFrame(t), b=congoFrame(t+dt);
    a.dancers.forEach((p,i)=>{
      const q=b.dancers[i]!;
      assert.ok(Math.hypot(q.x-p.x,q.y-p.y)/(2*dt*28)<5,`Sprint at ${t}`);
      assert.ok(Math.abs(q.angle-p.angle)/(2*dt)<400,`Spin burst at ${t}`);
    });
    for(const hand of a.hands.filter(h=>h.reach>0.8)) {
      const [p,q]=hand.dancers.map(i=>a.dancers[i]!);
      assert.ok(Math.hypot(p!.x-q!.x,p!.y-q!.y)<=3*28+0.01,`Overstretched hold at ${t}`);
    }
  }
});

test('Congo keeps four identities and their roles, with no collisions or leaving the floor',()=>{
  for (let t=0;t<=16;t+=0.005) {
    const {dancers}=congoDance.frame(t,3,12);
    assert.deepEqual(dancers.map(d=>[d.id,d.role]),[['A','leader'],['B','follower'],['C','leader'],['D','follower']]);
    for (const [i,a] of dancers.entries()) {
      assert.ok(Number.isFinite(a.angle));
      assert.ok(Math.hypot(a.x,a.y)<177,`Outside floor at ${t}: ${a.id}`);
      // Include room for the rendered body's side-to-side lean.
      for (const b of dancers.slice(i+1)) assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=30,`Overlap ${a.id}/${b.id} at ${t}`);
    }
  }
});

// The last figure is the jump, which lands on the next downbeat instead.
test('Congo closes its cycle and has no position, facing, or support jumps',()=>{
  const before=congoFrame(16), after=congoFrame(0);
  for (const [i,a] of before.dancers.entries()) {
    const b=after.dancers[i]!;
    assert.equal(a.x,b.x);assert.equal(a.y,b.y);assert.equal(a.weight,b.weight);
    assert.ok(Math.abs(Math.sin((a.angle-b.angle)*Math.PI/360))<1e-8);
  }
  assert.deepEqual(before.hands,after.hands);
  for(let t=0;t<16;t+=0.01) {
    const a=congoFrame(t).dancers,b=congoFrame(t+0.00001).dancers;
    a.forEach((p,i)=>{
      assert.ok(Math.hypot(p.x-b[i]!.x,p.y-b[i]!.y)<0.02);
      assert.ok(Math.abs(p.angle-b[i]!.angle)<0.1);
      assert.ok(Math.abs(p.gazeAngle!-b[i]!.gazeAngle!)<0.1);
    });
  }
});

test('Congo exchanges sides twice, with the leader inside first and behind on the return',()=>{
  const at=(t:number)=>congoFrame(t).dancers;
  assert.ok(at(3.1)[0]!.y<at(3.1)[1]!.y);
  assert.ok(at(4)[0]!.x>at(4)[1]!.x);
  assert.ok(at(6.3)[0]!.y>at(6.3)[1]!.y);
  assert.ok(at(7)[0]!.x<at(7)[1]!.x);
  assert.ok(congoFrame(3.1).hands.every(h=>h.arch!>0.9));
});

test('Congo followers clear the diagonal before leaders pass right shoulders',()=>{
  const diagonal=congoFrame(8.1).dancers;
  // B faces NW: D is on B's left (SW), not a head-on crossing.
  assert.ok(diagonal[1]!.x>diagonal[3]!.x);
  assert.ok(diagonal[1]!.y<diagonal[3]!.y);
  const across=congoFrame(9.2).dancers;
  // A faces E: C passes to its right (south).
  assert.ok(across[0]!.y<across[2]!.y);
  assert.ok(across[1]!.y<-40 && across[3]!.y>40);
  const far=congoFrame(11).dancers;
  assert.ok(far[0]!.x>0 && far[0]!.y<0);
  assert.ok(far[1]!.x<0 && far[1]!.y<0);
});

test('Congo uses the long left support followed by right-left-right, anticipating the retreat',()=>{
  assert.deepEqual(congoDance.contacts,[0,2,2.5,3]);
  for(const [beat,weight] of [[0,-1],[2,1],[2.5,-1],[3,1]])
    assert.equal(congoFrame((beat!+0.23)/4).weight,weight);
  assert.equal(congoFrame(0.45).weight,-1);
  assert.ok(congoFrame(0.95).dancers[0]!.y>congoFrame(0.75).dancers[0]!.y);
});

test('Congo opposites meet in the pass, and followers cross each diagonal before the leaders',()=>{
  const nearest=(i:number,j:number,from:number,to:number)=>{
    let distance=Infinity, count=from;
    for(let c=from;c<=to;c+=0.05) {
      const {dancers}=congoFrame((c-1)/4),d=Math.hypot(dancers[i]!.x-dancers[j]!.x,dancers[i]!.y-dancers[j]!.y);
      if(d<distance){distance=d;count=c;}
    }
    return {distance,count};
  };
  assert.ok(nearest(0,3,25,30).distance<45);
  for(const [from,to] of [[32,41],[48,56]] as const)
    assert.ok(nearest(0,2,from,to).count>nearest(1,3,from,to).count+2);
});

test('Congo option leaves out one turn after the palms',()=>{
  const turn=(stepBack:boolean,i:number)=>{
    const at=(count:number)=>congoVariantFrame((count-1)/4,stepBack).dancers[i]!.angle;
    return at(26)-at(18);
  };
  for(const i of [0,1])assert.ok(Math.abs(turn(true,i)-turn(false,i)-360)<1e-6);
});

// Both couples in every film where the ending is visible, and Pécheux's steps 7 and 8.
test('Congo followers go round behind the leader into the middle and jump home from there',()=>{
  const couple=(count:number)=>{
    const [leader,follower]=congoFrame((count-1)/4).dancers;
    return {x:follower!.x-leader!.x,y:follower!.y-leader!.y};
  };
  // The first couple faces up the page: larger y is outside the set, smaller x the far side.
  assert.ok(couple(60).y>40&&couple(60).x<-20,'waits behind');
  assert.ok(couple(61.5).x<-30,'passes the far side');
  assert.ok(couple(63).y<-30,'arrives in the middle');
  assert.ok(couple(64.9).x>30,'lands at home');
  let turned=0;
  for(let c=60;c<64.9;c+=0.05) {
    const a=couple(c),b=couple(c+0.05);
    turned+=Math.atan2(a.x*b.y-a.y*b.x,a.x*b.x+a.y*b.y);
  }
  assert.ok(turned>Math.PI,'the long way round, clockwise');
  assert.deepEqual(congoFrame(62.7/4).dancers.map(d=>d.elevation),[0,1,0,1]);
});

// Leaders walk the short side without swinging out of its line.
test('Congo leaders go straight along the side while the followers cross',()=>{
  for(const [from,to] of [[31.4,36.1],[47.6,52.4]] as const) {
    const xs:number[]=[],ys:number[]=[];
    for(let c=from;c<=to;c+=0.05) {const a=congoFrame((c-1)/4).dancers[0]!;xs.push(a.x);ys.push(a.y);}
    assert.ok(Math.max(...xs)-Math.min(...xs)<1.5,`sideways ${Math.max(...xs)-Math.min(...xs)}`);
    assert.ok(Math.max(...ys)-Math.min(...ys)>35);
    ys.slice(1).forEach((y,i)=>assert.ok(from<40 ? y<=ys[i]!+0.01 : y>=ys[i]!-0.01));
  }
});
