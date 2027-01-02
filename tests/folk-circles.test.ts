import test from 'node:test';
import assert from 'node:assert/strict';
import { tzadikFrame, drumulFrame, tzadikPhrases, drumulPhrases } from '../src/dances/folk-circles.ts';
import { itemAt } from '../src/utils/indexed.ts';

for(const [name,frame,duration,links] of [['Tzadik',tzadikFrame,12,10],['Drumul',drumulFrame,16,10]] as const) {
  test(`${name}: whole score preserves neighbours, spacing and cycle continuity`,()=>{
    for(let t=0;t<=duration;t+=0.025) {
      const state=frame(t);
      assert.equal(state.dancers.length,10);
      assert.equal(state.hands.length,links);
      for(const [i,d] of state.dancers.entries()) {
        assert.equal(d.role,undefined);
        assert.ok(Number.isFinite(d.angle));
        for(const other of state.dancers.slice(i+1))assert.ok(Math.hypot(d.x-other.x,d.y-other.y)>28);
      }
    }
    const end=frame(duration), next=frame(0,1);
    end.dancers.forEach((d,i)=>{
      const n=itemAt(next.dancers,i);
      assert.ok(Math.hypot(d.x-n.x,d.y-n.y)<1e-8);
      assert.ok(Math.abs(Math.sin((d.angle-n.angle)*Math.PI/360))<1e-8);
      assert.equal(d.weight,n.weight);
    });
  });
}
test('Drumul stamps the free foot without travel or weight transfer; holds are quiet',()=>{
  for(const [beat,foot,weight] of [[5,-1,1],[6,-1,1],[13,1,-1],[14,1,-1],[44,1,-1],[45,1,-1],[46,1,-1]] as const) {
    const a=itemAt(drumulFrame(beat/4).dancers,0);
    const b=itemAt(drumulFrame((beat+0.15)/4).dancers,0);
    assert.equal(b.weight,weight);
    assert.ok((foot===-1?b.stampLeft:b.stampRight)!>0.9);
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-8);
  }
  for(const beat of [7,15,47,63]) {
    const d=itemAt(drumulFrame((beat+0.2)/4).dancers,0);
    assert.equal(d.stampLeft,0);assert.equal(d.stampRight,0);
  }
});
test('Tzadik travels anticlockwise, makes a complete clockwise turn with hands released',()=>{
  const a=itemAt(tzadikFrame(0).dancers,0), b=itemAt(tzadikFrame(0.75).dancers,0);
  assert.ok(a.x*b.y-a.y*b.x<0);
  const pose=(beat:number)=>itemAt(tzadikFrame(beat/4).dancers,0);
  const facing=(d:ReturnType<typeof pose>)=>d.angle-(Math.atan2(d.y,d.x)*180/Math.PI-90);
  for(const start of [16,32]) {
    for(let count=0;count<6;count++) {
      const a=pose(start+count),b=pose(start+count+1);
      assert.ok(a.x*b.y-a.y*b.x<0,'Every lead-in and turning step advances anticlockwise');
    }
    // Positive facing has a forward component along the path; negative has
    // a backward component. Both retain the same direction of body travel.
    for(const count of [1,2])assert.ok(Math.sin(facing(pose(start+count))*Math.PI/180)>0.5);
    for(const count of [3,4])assert.ok(Math.sin(facing(pose(start+count))*Math.PI/180)<-0.5);
    const turn=facing(pose(start+6))-facing(pose(start+4));
    assert.ok(turn>=360 && turn<=450,'Right turn includes alignment from backward to inward');
    assert.ok(Math.abs(Math.sin(facing(pose(start+6))*Math.PI/180))<1e-8);
    for(const [open,cross,recover] of [[7,8,9],[10,11,12]] as const) {
      const a=pose(start+open),b=pose(start+cross),c=pose(start+recover);
      assert.ok(Math.hypot(b.x-a.x,b.y-a.y)<1e-8,'Lean over the support without travelling inward');
      assert.ok(b.bodyLean!.y<-4,'Torso inclines inward');
      assert.equal(c.bodyLean!.y,0,'Torso recovers');
      assert.ok(Math.hypot(a.x-c.x,a.y-c.y)<1e-8,'Recover to supporting foot');
    }
  }
  const reach=(beat:number)=>itemAt(tzadikFrame(beat/4).hands,0).reach;
  for(const beat of [0,2,6,12,18,28,31,44,47])assert.equal(reach(beat),1,`Hands joined at ${beat}`);
  for(const beat of [20.2,21,24,27,37,40])assert.equal(reach(beat),0,`Free from the turn until the sways, at ${beat}`);
  assert.equal(tzadikPhrases.length,12);assert.equal(drumulPhrases.length,16);
});

test('Drumul crosses and opens on opposite diagonals, twisting the hips more than the facing',()=>{
  for(const start of [32,36,40,48,52,56]) {
    const pose=(beat:number)=>itemAt(drumulFrame(beat/4,0,10,false).dancers,0);
    const home=pose(start),cross=pose(start+1),recover=pose(start+2),open=pose(start+3),end=pose(start+4);
    const twist=(d:typeof home)=>d.angle-(Math.atan2(d.y,d.x)*180/Math.PI-90);
    const normalized=(angle:number)=>((angle+180)%360+360)%360-180;
    assert.ok(normalized(twist(cross))<0);
    assert.ok(normalized(twist(open))>0);
    assert.ok((cross.hipAngle??0)<-20 && (open.hipAngle??0)>20);
    assert.ok(cross.bodyLean!.x<0 && cross.bodyLean!.y<0);
    assert.ok(open.bodyLean!.x>0 && open.bodyLean!.y>0);
    assert.ok(Math.hypot(cross.x-home.x,cross.y-home.y)<3,'Hip emphasis uses little floor travel');
    assert.ok(home.x*cross.y-home.y*cross.x>0,'Cross toward own left');
    assert.ok(home.x*open.y-home.y*open.x<0,'Open toward own right');
    for(const d of [recover,end]) {
      assert.ok(Math.hypot(d.x-home.x,d.y-home.y)<1e-8);
      assert.equal(d.hipAngle,0);
      assert.deepEqual(d.bodyLean,{x:0,y:0});
    }
  }
});


test('Drumul has quiet holds, correct support and no jumps at all figure boundaries',()=>{
  const stamps=[5,6,13,14,21,22,29,30,44,45,46,60,61,62];
  const holds=[7,15,23,31,47,63];
  for(let beat=0;beat<64;beat++) {
    const state=drumulFrame((beat+0.15)/4);
    const dancer=itemAt(state.dancers,0);
    const stamping=(dancer.stampLeft??0)>0 || (dancer.stampRight??0)>0;
    assert.equal(stamping,stamps.includes(beat),`Stamp at count ${beat+1}`);
    if(stamps.includes(beat)||holds.includes(beat)) {
      const before=itemAt(drumulFrame(beat/4).dancers,0);
      assert.equal(dancer.weight,before.weight);
      assert.ok(Math.hypot(dancer.x-before.x,dancer.y-before.y)<1e-8);
    }
    if(beat>0) {
      const before=drumulFrame((beat-1e-6)/4),after=drumulFrame((beat+1e-6)/4);
      for(let i=0;i<10;i++) {
        const a=itemAt(before.dancers,i),b=itemAt(after.dancers,i);
        assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-4);
        assert.ok(Math.abs(a.weight!-b.weight!)<1e-4);
      }
    }
  }
});

test('Drumul leap: off the floor just before each crossing step, and nowhere else',()=>{
  const pose=(beat:number)=>itemAt(drumulFrame(beat/4).dancers,0);
  for(let beat=0;beat<64;beat+=0.05) {
    const plain=itemAt(drumulFrame(beat/4,0,10,false).dancers,0),leap=pose(beat);
    for(const part of ['x','y','angle','weight','stampLeft','stampRight'] as const)assert.equal(leap[part],plain[part]);
    const nearest=Math.round(beat/4)*4,crossing=nearest>=32&&nearest%16<12&&nearest<64;
    if(leap.elevation!>0)assert.ok(crossing&&beat-nearest>-0.46&&beat-nearest<0.16,`In the air at ${beat}`);
    assert.ok(Math.abs(pose(beat+0.01).elevation!-leap.elevation!)<0.05);
    assert.ok(Math.abs(pose(beat+0.01).hipAngle!-leap.hipAngle!)<2);
  }
  for(const beat of [32,36,40,48,52,56])assert.ok(pose(beat-0.12).elevation!>0.5);
});
