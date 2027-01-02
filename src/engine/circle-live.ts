import { chapelloiseFrame, maxPairCount } from '../dances/chapelloise.ts';
import { closestTurn, Regrouping, regroupingTime, type Clock } from './regrouping.ts';
import { itemAt } from '../utils/indexed.ts';
import { label } from '../utils/label.ts';
import { blend } from './rhythm.ts';
import type { Dance, LiveFrame } from '../model.ts';

interface Formation { leaders: string[]; followers: string[]; rotation: number; origin: number;
  /** Partners who stay together still face the way they did when a part changed, and
   * turn on round each other from there: in a straight line they would collide. */
  twist: { degrees: number; elapsed: number; partners: ReadonlyMap<string,string> } }

const mod = (n: number, size: number) => ((n%size)+size)%size;

/** Close enough to dance together. */
const close = 50;
/** Couples who dance together in both states, and how far round each other they stand
 * in `to` from where they stand in `from`, the shorter way. All couples do the same. */
function twistBetween(from: LiveFrame, to: LiveFrame): Formation['twist'] {
  const were=new Map(to.dancers.map(d=>[d.id,d])), partners=new Map<string,string>();
  let degrees=0;
  for(const a of from.dancers.filter(({role})=>role==='leader')) {
    const b=from.dancers.filter(({role})=>role==='follower').sort((x,y)=>Math.hypot(x.x-a.x,x.y-a.y)-Math.hypot(y.x-a.x,y.y-a.y))[0];
    if(!b||Math.hypot(b.x-a.x,b.y-a.y)>close)continue;
    const c=were.get(a.id)!,d=were.get(b.id)!;
    if(Math.hypot(d.x-c.x,d.y-c.y)>close)continue;
    const turn=Math.atan2(d.y-c.y,d.x-c.x)-Math.atan2(b.y-a.y,b.x-a.x);
    degrees=Math.atan2(Math.sin(turn),Math.cos(turn))*180/Math.PI;
    partners.set(a.id,b.id).set(b.id,a.id);
  }
  return {degrees,elapsed:0,partners};
}

/** The roster owns identity; the choreography only supplies moving places. */
export class CircleLive {
  private formation: Formation;
  private readonly regrouping: Regrouping;
  /** Pairs who left: the next to join, so that a pair on its way out can turn back. */
  private readonly away: [string, string][] = [];
  private nextIdentity = 0;
  private choreography: (time: number, cycle: number, pairs: number) => LiveFrame;
  private progression: number;
  private cycleTurn: ((pairs: number) => number) | undefined;
  constructor(count: number, choreography: (time: number, cycle: number, pairs: number) => LiveFrame = chapelloiseFrame, progression = 1, cycleTurn?: (pairs: number) => number, clock?: Clock) {
    this.choreography=choreography;
    this.progression=progression;
    this.cycleTurn=cycleTurn;
    if(!Number.isInteger(count)||count<0||count>maxPairCount)throw new RangeError('Invalid pair count');
    this.formation={leaders:[],followers:[],rotation:0,origin:0,twist:{degrees:0,elapsed:0,partners:new Map()}};
    for(let i=0;i<count;i++)this.append(this.formation);
    this.regrouping=new Regrouping(this.dancing(this.formation),true,clock);
  }
  private append(formation: Formation): void {
    formation.leaders.push(label(this.nextIdentity++));
    formation.followers.push(label(this.nextIdentity++));
  }
  get count(): number { return this.formation.leaders.length; }
  get moving(): boolean { return this.regrouping.moving; }
  get canAdd(): boolean { return this.count < maxPairCount; }
  get canRemove(): boolean { return this.count > 0; }

  /** Dance another version from here on, with the same partners. */
  become({frame,progression=1,cycleTurn}: Pick<Dance,'frame'|'progression'|'cycleTurn'>, cycle: number, time = 0): void {
    const old=this.formation, count=old.leaders.length;
    if(this.progression===0){
      const before=this.evaluate(old,time,cycle);
      this.choreography=frame;
      const next: Formation={...old,twist:{degrees:0,elapsed:0,partners:new Map()}};
      if(count>0)next.rotation+=closestTurn(before,this.evaluate(next,time,cycle));
      this.formation=next;
      next.twist=twistBetween(this.evaluate(next,time,cycle),before);
      this.regrouping.change(this.dancing(this.formation),time,cycle);
      return;
    }
    const offset=count>1?cycle-old.origin:0,before=this.evaluate(old,time,cycle);
    const next: Formation={
      leaders:old.leaders, followers:old.leaders.map((_,i)=>itemAt(old.followers,mod(i-this.progression*offset,count))),
      twist:{degrees:0,elapsed:0,partners:new Map()}, rotation:old.rotation+(count>1?offset*(this.cycleTurn?.(count)??-Math.PI/count):0), origin:cycle,
    };
    this.choreography=frame; this.progression=progression; this.cycleTurn=cycleTurn;
    // Two versions may have different partners at this moment. Whoever dances together
    // now stays together: keep the couples that move people least.
    const places=new Map(before.dancers.map(d=>[d.id,d]));
    let least=Infinity;
    for(const shift of count>1?[0,1,-1,2,-2]:[0]){
      const formation: Formation={...next,followers:next.followers.map((_,i)=>itemAt(next.followers,mod(i+shift,count)))};
      if(shift&&count>1)formation.rotation+=closestTurn(before,this.evaluate(formation,time,cycle));
      const cost=this.evaluate(formation,time,cycle).dancers.reduce((sum,d)=>sum+(d.x-places.get(d.id)!.x)**2+(d.y-places.get(d.id)!.y)**2,0);
      if(cost<least-1e-6){least=cost;this.formation=formation;}
    }
    this.formation.twist=twistBetween(this.evaluate(this.formation,time,cycle),before);
    this.regrouping.change(this.dancing(this.formation),time,cycle);
  }

  change(action: 'add'|'remove', cycle: number, time = 0): boolean {
    const old=this.formation, count=old.leaders.length;
    if(action==='add' && count>=maxPairCount || action!=='add' && count===0)return false;
    const offset=this.progression!==0 && count>1?cycle-old.origin:0;
    // The pairs at the start of this cycle, when rebasing the ring.
    const followers=old.leaders.map((_,i)=>itemAt(old.followers,mod(i-this.progression*offset,count)));
    const rotation=old.rotation+(count>1?offset*(this.cycleTurn?.(count)??-Math.PI/count):0);
    const next: Omit<Formation,'leaders'|'followers'>={rotation,twist:old.twist,origin:this.progression===0?old.origin:cycle};
    const size=count+(action==='add'?1:-1);
    const newcomers=action==='add'?this.away.pop()??[label(this.nextIdentity++),label(this.nextIdentity++)] as [string,string]:undefined;
    const before=this.evaluate(old,time,cycle);
    // Partners change during a cycle. Whoever dances together now stays together:
    // try the couples of each stage and keep the one that moves people least.
    let best: {cost: number; formation: Formation; left?: [string,string]}|undefined;
    for(let stage=0;stage<=(count>1?Math.abs(this.progression):0);stage++){
      const passed=Math.sign(this.progression)*stage;
      const couples=old.leaders.map((leader,i): [string,string]=>[leader,itemAt(followers,mod(i-passed,count))]);
      const left=newcomers?undefined:couples.pop();
      if(newcomers)couples.push(newcomers);
      const formation: Formation={...next,leaders:couples.map(([leader])=>leader),followers:couples.map((_,i)=>itemAt(couples,mod(i+passed,size))[1])};
      if(Math.min(count,size)>1)formation.rotation+=closestTurn(before,this.evaluate(formation,time,cycle));
      const places=new Map(before.dancers.map(d=>[d.id,d]));
      const cost=this.evaluate(formation,time,cycle).dancers.reduce((sum,d)=>{
        const was=places.get(d.id);
        return was?sum+(d.x-was.x)**2+(d.y-was.y)**2:sum;
      },0);
      if(!best||cost<best.cost-1e-6)best={cost,formation,...(left?{left}:{})};
    }
    if(best!.left)this.away.push(best!.left);
    const to=this.formation=best!.formation;
    this.regrouping.change(this.dancing(to),time,cycle);
    return true;
  }
  advance(milliseconds: number): void { this.formation.twist.elapsed+=milliseconds; this.regrouping.advance(milliseconds); }
  restart(): void {
    this.formation={...this.formation,origin:0,rotation:0,twist:{degrees:0,elapsed:0,partners:new Map()}};
    this.regrouping.settle(this.dancing(this.formation));
  }
  frame(time: number,cycle: number): LiveFrame { return this.regrouping.frame(time,cycle); }
  private dancing(formation: Formation): (time: number,cycle: number) => LiveFrame {
    const {choreography,progression}=this;
    return (time,cycle)=>this.evaluate(formation,time,cycle,choreography,progression);
  }
  private evaluate(formation: Formation,time: number,cycle: number,choreography=this.choreography,progression=this.progression): LiveFrame {
    const count=formation.leaders.length;
    if(count===0)return {dancers:[],hands:[],weight:0,section:choreography(time,cycle,2).section};
    // One pair waits for another pair before starting the mixer.
    const waiting=count===1 && progression!==0;
    const state=choreography(waiting?0:time,waiting?0:cycle-formation.origin,count);
    const cos=Math.cos(formation.rotation),sin=Math.sin(formation.rotation);
    const dancers=state.dancers.map((d,i)=>({...d,id:itemAt(i%2?formation.followers:formation.leaders,Math.floor(i/2)),x:d.x*cos-d.y*sin,y:d.x*sin+d.y*cos,angle:d.angle+formation.rotation*180/Math.PI}));
    const twist=formation.twist.degrees*(1-blend(formation.twist.elapsed/regroupingTime));
    if(twist===0)return {...state,dancers};
    const c=Math.cos(twist*Math.PI/180),s=Math.sin(twist*Math.PI/180);
    const people=new Map(dancers.map(d=>[d.id,d]));
    return {...state,dancers:dancers.map(d=>{
      const partner=people.get(formation.twist.partners.get(d.id)??'');
      if(!partner)return d;
      const x=(d.x-partner.x)/2,y=(d.y-partner.y)/2;
      return {...d,x:d.x-x+x*c-y*s,y:d.y-y+x*s+y*c,angle:d.angle+twist};
    })};
  }
}
