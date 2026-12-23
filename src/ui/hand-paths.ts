import type { Dancer, HandReach, Position } from '../model.ts';

const lerp=(a:Position,b:Position,t:number):Position=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const local=(d:Dancer,x:number,y:number):Position=>{
  const angle=d.angle*Math.PI/180;
  return {x:d.x+x*Math.cos(angle)-y*Math.sin(angle),y:d.y+x*Math.sin(angle)+y*Math.cos(angle)};
};
function curve(start:Position,control:Position,end:Position,t:number):string {
  const c=lerp(start,control,t),p=lerp(c,lerp(control,end,t),t);
  return `M ${start.x} ${start.y} Q ${c.x} ${c.y} ${p.x} ${p.y}`;
}
/** Two coloured arms, each growing from its own dancer to a shared hand. */
export function handPaths(from:Dancer,to:Dancer,hand:HandReach):[string,string] {
  if (hand.secondHand) {
    // The pair wheels about the midpoint. One hand stays connected as they
    // open side by side, while the other retracts to its own shoulder.
    const extra = hand.secondHand;
    const dx = to.x-from.x, dy = to.y-from.y;
    const scale = 12/(Math.hypot(dx,dy)||1);
    const offset = (p:Position,f:number) => ({x:p.x-dy*scale*f,y:p.y+dx*scale*f});
    const arms = (a:Dancer,b:Dancer) => {
      const arm = (side:number,reach:number) => curve(
        offset(a,0.7*side), offset(lerp(a,b,0.25),1.35*side),
        offset(lerp(a,b,0.5),side), hand.reach*reach,
      );
      return arm(extra,1)+' '+arm(-1,extra);
    };
    return [arms(from,to),arms(to,from)];
  }
  if(hand.shoulderHold!==undefined) {
    const right=local(from,12,0),left=local(to,-12,0);
    const joined=lerp(right,left,0.5+hand.shoulderHold*0.5);
    const elbow=(d:Dancer,start:Position)=>{
      const middle=lerp(start,joined,0.5),forward=local(d,0,-5);
      return {x:middle.x+forward.x-d.x,y:middle.y+forward.y-d.y};
    };
    return [curve(right,elbow(from,right),joined,hand.reach),curve(left,elbow(to,left),joined,hand.reach)];
  }
  if(hand.swing) {
    // Four arms: each right arm goes straight to the back of the partner's
    // near (right) shoulder; each left arm reaches across in front of its own
    // body to the partner's waist, passing under the right arms.
    const hold=(d:Dancer,partner:Dancer)=>{
      const right=local(d,12,0),shoulder=local(partner,10,5);
      const left=local(d,-12,0),waist=local(partner,5,-12);
      return `${curve(right,lerp(right,shoulder,0.5),shoulder,hand.reach)} ${curve(left,local(d,-3,-17),waist,hand.reach)}`;
    };
    return [hold(from,to),hold(to,from)];
  }
  if(hand.promenade) {
    // Two arms behind the couple: the first dancer's reaches round the
    // partner's back to the far side of the waist, the partner's rests on the
    // first dancer's near shoulder from behind. Opening the hold slides both
    // back to the one line of a plain hold.
    const p=hand.promenade,middle=lerp(from,to,0.5);
    const angle=from.angle*Math.PI/180;
    const side=(to.x-from.x)*Math.cos(angle)+(to.y-from.y)*Math.sin(angle)<0?-1:1;
    const arm=(d:Dancer,shoulder:Position,elbow:Position,rest:Position)=>{
      const start=lerp(d,shoulder,p),end=lerp(middle,rest,p);
      return curve(start,lerp(lerp(start,end,0.5),elbow,p),end,hand.reach);
    };
    return [arm(from,local(from,side*12,0),local(to,-side*6,24),local(to,side*7,13)),
      arm(to,local(to,-side*12,0),local(from,side*20,16),local(from,side*7,11))];
  }
  const distance=Math.hypot(to.x-from.x,to.y-from.y)||1,arch=hand.arch??0;
  const control={x:(from.x+to.x)/2-(to.y-from.y)/distance*arch,y:(from.y+to.y)/2+(to.x-from.x)/distance*arch};
  return [curve(from,control,to,hand.reach/2),curve(to,control,from,hand.reach/2)];
}
/** The two arms of a dancer who holds nobody, in the same line style as a
 * hold: each leaves the body sideways and bends toward its hand. */
export function freeArmPaths(d:Dancer):string[] {
  if(!d.arms)return [];
  return [d.arms.left,d.arms.right].map((hand,i)=>{
    const elbow=local(d,(i?1:-1)*16,hand.y/4),end=local(d,hand.x,hand.y);
    return `M ${d.x} ${d.y} Q ${elbow.x} ${elbow.y} ${end.x} ${end.y}`;
  });
}
