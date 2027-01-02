import { blend, countedSupport } from '../engine/rhythm.ts';
import { stepTravel } from '../engine/step-travel.ts';
import { defaultPairCount, maxPairCount } from './chapelloise.ts';
import type { Dancer, HandReach, Position } from '../model.ts';

// Olivier Pécheux's 64-count bal-folk version (April 2010).
// Four walking steps for each advance/retreat; swing uses right-foot support.
// Floor distances, swing revolutions and promenade distance are illustrative.
const ring = 170;
const orbit = 22;
const centerRadius = 150;
const degrees = 180/Math.PI;
const polar = (r:number,a:number):Position => ({x:r*Math.cos(a),y:r*Math.sin(a)});
const mix = (a:Position,b:Position,u:number):Position => ({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u});
const turn = (a:number,b:number,u:number) => a+(((b-a)%360+540)%360-180)*u;
const heading = (a:Position,b:Position) => Math.atan2(b.x-a.x,a.y-b.y)*degrees;
// Swing hold from AccroFolk (accrofolk.net/danses-folks/cercle-circassien):
// right hand on the partner's right shoulder, left hand at the waist. Partners
// stand right side to right side, so each is turned left of facing the other.
const swingStance = 45;

// Walking advances on each support; a swing gets a push every other count.
const travel = (count: number, length: number) => stepTravel(count, length, 1, 0.45, 0);
function walkingWeight(count:number):number {
  return countedSupport(count, [0,1], 2, 0.22, 1);
}

/** Parts that differ between groups; docs/variations.md lists the films. */
export interface CercleWays {
  /** Counts 17–32: a chain round the circle instead of going in and out, or claps while the followers are in. */
  middle?: 'chain' | 'clap';
  /** The follower turns under the arm into the circle on the last counts. */
  underarm?: boolean;
  /** The follower turns under the arm out of the swing, into the promenade. */
  unwind?: boolean;
}
/** Each cycle of the chain version moves the circle on by three quarters of a place more. */
export const chainTurn = (pairs: number) => pairs ? -3*Math.PI/pairs : 0;

// The chain, counts 0–18: in the films it runs on into the swing, which ends on time.
// Partners pass by the right, go round the next dancer by the left and back, pass by the
// right again, go round the dancer on the other side, and touch right palms in passing
// on the way to the dancer they turned first. Nobody stops. Both partners walk the same
// way, mirrored: `along` is measured from the couple's own middle, positive toward the
// leader's place, and `out` from the line they walk on. Shares of half a place, then units.
const lane = 16.5, chainEnd = 34, around = lane*Math.PI/2.25;
const knots: readonly { c: number; along: [number, number]; out: number; speed: [number, number, number] }[] = [
  {c:0,along:[0.5,0],out:0,speed:[0,0,0]},
  {c:1.5,along:[0,0],out:-lane,speed:[-0.3,-9,0]},
  {c:4,along:[-1,0],out:lane,speed:[0,-around,0]},
  {c:5.15,along:[-1,-lane],out:0,speed:[0,0,-around]},
  {c:6.3,along:[-1,0],out:-lane,speed:[0,around,0]},
  {c:9,along:[0,0],out:lane,speed:[0.3,9,0]},
  {c:12,along:[1,0],out:-lane,speed:[0,around,0]},
  {c:13.1,along:[1,lane],out:0,speed:[0,0,around]},
  {c:14.2,along:[1,0],out:lane,speed:[0,-around,0]},
  {c:16.4,along:[0,0],out:-lane,speed:[-0.4,-9,0]},
  // Into the clockwise swing along its circle, already on the inside.
  {c:18,along:[-1,orbit*Math.SQRT1_2],out:-orbit*Math.SQRT1_2,speed:[0,-14,-14]},
];
/** Where the leader is in the chain; the follower is straight across the couple's middle. */
function chainPlace(c:number,half:number):{along:number;out:number} {
  let i=0;
  while(i<knots.length-2&&c>=knots[i+1]!.c)i++;
  const a=knots[i]!,b=knots[i+1]!,h=b.c-a.c,u=Math.max(0,Math.min(1,(c-a.c)/h));
  const hermite=(p:number,v:number,q:number,w:number)=>p*(1+2*u)*(1-u)**2+v*h*u*(1-u)**2+q*u*u*(3-2*u)-w*h*u*u*(1-u);
  const units=([share,more]:readonly [number,number])=>share*half+more;
  return {along:hermite(units(a.along),units([a.speed[0],a.speed[1]]),units(b.along),units([b.speed[0],b.speed[1]])),out:hermite(a.out,a.speed[2],b.out,b.speed[2])};
}
/** Arms up to a clap on each count, hands meeting in front. */
const clapping=(count:number)=>{
  const open=Math.sin(Math.PI*count)**2,up=blend((count-16)/0.5)*(1-blend((count-23.4)/0.6));
  return {left:{x:-(3+9*open)*up-10*(1-up),y:-19*up},right:{x:(3+9*open)*up+10*(1-up),y:-19*up}};
};

export function cercleFrame(time:number,cycle=0,pairCount=defaultPairCount,{middle,underarm=false,unwind=false}:CercleWays={}) {
  const chain=middle==='chain',way=chain?-1:1;
  if(!Number.isInteger(pairCount)||pairCount<1||pairCount>maxPairCount)throw new RangeError(`Cercle requires 1–${maxPairCount} pairs`);
  const count=Math.max(0,Math.min(64,time*4));
  const spacing=2*Math.PI/pairCount;
  const mod=(n:number)=>((n%pairCount)+pairCount)%pairCount;
  const rotation=cycle*(chain?chainTurn(pairCount):-spacing/2);
  const dancers:Dancer[]=[],hands:HandReach[]=[];
  const depth=55;
  const excursion=(local:number)=>depth*(local<4?travel(local,4):1-travel(local-4,4));
  for(let identity=0;identity<pairCount*2;identity++) {
    const follower=identity%2===1;
    const pair=mod(Math.floor(identity/2)-(follower?way*cycle:0));
    const base=pair*spacing+rotation-(follower?spacing/2:0);
    // At the start, a leader swings with the follower on their left; after the
    // chain, with the one beyond their partner on the right.
    const swingPair=follower?pair-way:pair;
    // Use the same unwrapped angle for both members of each swing pair.
    const centerAngle=swingPair*spacing+rotation+spacing*(chain?-0.75:0.25);
    const center=polar(centerRadius,centerAngle);
    const startOrbit=centerAngle-(chain?-0.75:0.5)*Math.PI+(follower?Math.PI:0);
    const offset=polar(orbit,startOrbit);
    const swingStart={x:center.x+offset.x,y:center.y+offset.y};
    let pose=polar(ring,base),angle=base*degrees-90,weight=walkingWeight(count);
    if(count<16)pose=polar(ring-excursion(count%8),base);
    else if(count<chainEnd&&chain){
      const c=count-16,radius=ring+(centerRadius-ring)*blend(c),middleAngle=pair*spacing+rotation-spacing/4;
      const side=follower?-1:1,{along,out}=chainPlace(c,centerRadius*spacing/2);
      const theta=middleAngle+side*along/centerRadius;
      pose=polar(radius+side*out,theta);
      // Turn to the partner; every turn by the left hand goes half round to the left.
      const inward=theta*degrees-90;
      angle=inward+(follower?-90:90)*blend(c/1.1)-180*blend((c-3.6)/3)-180*blend((c-11.6)/3);
      angle=turn(angle,heading(swingStart,center)-swingStance,blend(c-17));
      if(count>33.5)weight=walkingWeight(count+0.11);
    } else if(count<24){
      if(follower)pose=polar(ring-excursion(count-16),base);
      else weight=0;
    } else if(count<28){
      if(!follower){
        pose=polar(ring-depth*travel(count-24,4),base);
        angle-=180*blend(count-27);
      } else weight=0;
    } else if(count<32){
      const start=polar(follower?ring:ring-depth,base);
      const u=travel(count-(follower?30:28),follower?2:4);
      pose=mix(start,swingStart,u);
      const initial=base*degrees-(follower?90:270);
      angle=turn(initial,heading(swingStart,center)-swingStance,blend((count-28)/4));
      if(follower && count<30)weight=0;
      // Arrive on the pivot foot by the first swing count instead of mid-transfer.
      if(count>31.5)weight=walkingWeight(count+0.11);
    } else if(count<48){
      // One turn takes 1.6 to 2.2 seconds in the films: nearly half a turn on each push.
      // The chain comes in from the other side, a little later, and arrives in motion.
      const sweep=chain?6.25*Math.PI*stepTravel(count-chainEnd,14,2,0.3,0,0.2):7.5*Math.PI*stepTravel(count-32,16,2,0.3,0);
      const offset=polar(orbit,startOrbit+sweep);
      pose={x:center.x+offset.x,y:center.y+offset.y};
      angle=heading(pose,center)-swingStance;
      // The right foot remains the pivot; the left pushes every other beat.
      weight=1-0.3*Math.sin(Math.PI*((count-32)%2)/2)**2;
    } else {
      const u=travel(count-48,16),open=blend((count-62)/2);
      // The pivot foot already carries the weight; do not repeat its transfer.
      if(count<48.5)weight=1;
      const theta=centerAngle-spacing*u+(follower?-1:1)*spacing/4*open;
      const radius=centerRadius+(follower?orbit:-orbit);
      pose=polar(radius+(ring-radius)*open,theta);
      const tangent=(centerAngle-spacing*u)*degrees;
      angle=turn(tangent+(follower?-90:90)-swingStance,tangent,blend(count-48));
      if(underarm)angle=tangent+(theta*degrees-tangent)*open+(follower?270*stepTravel(count-60.4,3,1,0.3,0):-90*blend((count-62)/1.6))
        +(follower?-90-swingStance:90-swingStance)*(1-blend(count-48));
      else angle=turn(angle,theta*degrees-90,open);
    }
    // Once round to the right on top of opening out, as the first steps are walked.
    if(unwind&&follower&&count>48)angle+=360*stepTravel(count-48,3,1,0.3,0)-360;
    dancers.push({...pose,angle,weight,slot:pair,id:String.fromCharCode(65+identity),role:follower?'follower':'leader',...middle==='clap'&&!follower&&count>16&&count<24&&{arms:clapping(count)}});
  }
  const connections=new Map<string,HandReach>();
  const connect=(leader:number,follower:number,reach:number,hold:Pick<HandReach,'swing'|'promenade'|'arch'>={})=>{
    const key=`${leader}:${follower}`,old=connections.get(key);
    if(old)old.reach=Math.max(old.reach,reach);
    else connections.set(key,{dancers:[leader,follower],reach,...hold});
  };
  // The swing hold is taken on the way in and let go for the promenade, which
  // is walked in Pécheux's "position danse sociale": the leader's right hand
  // on the follower's lower back, her left hand on his shoulder, outer arms
  // free. That hold opens into the ring's single line as the circle re-forms
  // on the last two counts.
  const reachOut=chain?32.9:30,swinging=count>=reachOut&&count<48.25;
  const crossed=count<48.25?0:unwind&&count<53?blend((count-50.6)/1.2):underarm?1-blend((count-59)/1.2):1-blend((count-62)/1.5);
  // The joined hands go up over the follower's head.
  const arch=(underarm?24*blend((count-59.4)/0.8)*(1-blend((count-62.6)/1.2)):0)+(unwind?24*blend((count-48.2)/0.6)*(1-blend((count-50.6)/1)):0);
  /** Hands given and let go again within the chain. */
  const given=(from:number,to:number)=>chain?blend((count-16-from)/0.5)*(1-blend((count-16-to+0.5)/0.5)):0;
  const partnerReach=count<reachOut?0:swinging?blend((count-reachOut)/((chain?chainEnd:32)-reachOut))*(1-blend((count-47.5)/0.75)):blend((count-48.25)/0.75);
  for(let leader=0;leader<pairCount;leader++) {
    const right=mod(leader+way*cycle)*2+1,left=mod(leader+1+way*cycle)*2+1,beyond=mod(leader-1+way*cycle)*2+1;
    const next=chain?beyond:left;
    const circleReach=1-blend(count-15);
    connect(leader*2,right,Math.max(circleReach,given(0.4,2.3),given(8,9.9),given(15.1,16.9)));
    if(chain)connect(leader*2,left,Math.max(circleReach,given(10.9,14.9)));
    if(chain&&count<reachOut)connect(leader*2,beyond,given(2.9,7.3));
    else if(swinging)connect(leader*2,next,partnerReach,{swing:true});
    else connect(leader*2,next,Math.max(chain?0:circleReach,partnerReach),{...crossed>0&&{promenade:crossed},...arch>0&&{arch}});
    // The swing partner becomes the right neighbour; reach to the new left.
    connect(leader*2,chain?right:mod(leader+2+cycle)*2+1,blend(count-63));
  }
  hands.push(...connections.values());
  return {dancers,hands,weight:0,section:chain?(count<16?0:count<chainEnd?1:count<48?2:3):Math.min(3,Math.floor(count/16))};
}
