import { blend, countedSupport } from '../engine/rhythm.ts';
import type { Phrase } from '../engine/phrase-structure.ts';
import type { Dance, Dancer, HandReach, LiveFrame } from '../model.ts';

// The score uses the same one-based musical counts as research/motion/congo-counts.csv.
// Count 65 is the next downbeat. Travel, winding and attention have separate clocks.
type Mark = readonly [count: number, x: number, y: number];
type Turn = readonly [start: number, finish: number, degrees: number];

const approach: Mark[] = [[1,-36,62],[3.5,-36,32],[5,-36,43],[7.3,-36,68],[9,-36,54],[11,-39,33]];
const lead: Mark[] = [
  ...approach,
  // Take the inside of the arch, then meet the opposite follower.
  [12,-37,37],[13,-20,26],[14.2,5,18],[16,35,34],[17,37,29],[19,41,16],
  [20.5,46,29],[22.5,44,61],[23.6,37,72],
  // Return behind the partner and wind into the short side.
  [25,6,78],[26.8,-33,69],[28,-40,62],[30,-34,70],[31.5,-39,63],
  [33,-49,39],[35,-57,1],[36.5,-43,-8],
  // Right shoulder pass, chase, then circle over the supporting foot.
  [38.4,-3,-18],[40,32,-10],[41,41,-18],[43.5,40,-61],
  [44.5,34,-66],[45.7,30,-58],[47,40,-53],[48,47,-46],
  [50,57,-12],[51.6,51,13],[53,25,11],[55,-26,59],[56,-36,61],
  // Make room behind, meet right sides, step back to receive the partner.
  [57,-29,43],[58.7,-15,14],[59.4,-14,13],[61,-36,62],
  [62,-39,65],[63.5,-34,58],[65,-36,62],
];
const follow: Mark[] = [
  ...approach.map(([c,x,y]): Mark => [c,-x,y]),
  [12,37,37],[13,21,49],[14.2,-4,57],[16,-35,38],[17,-36,29],[19,-31,17],
  [20.5,-29,32],[22.5,-41,50],[23.6,-34,47],
  [25,-5,40],[26.8,31,34],[28,39,35],[30,44,48],[31.5,40,58],
  // Travel diagonally before the downbeat. Leave the middle to the leaders.
  [33,31,36],[35.3,17,-16],[37,-14,-47],[39,-36,-66],
  [40.5,-42,-58],[43.5,-40,-27],[45,-33,-29],[46.5,-40,-39],
  [48,-35,-29],[49,-23,-10],[50.5,-13,18],[52.5,16,43],[54.5,41,61],
  // Sweep behind the original partner, arrive face to face, spring back home.
  [56,43,73],[57,27,84],[58.5,-19,94],[59.42,-50,75],
  [60.2,-65,39],[61,-36,24],[62,-25,30],[63.5,10,46],[65,36,62],
];

// Tangents use the approach and departure on either side of a mark. A dancer
// can round a corner without stopping on both axes at once.
function route(marks: Mark[]) {
  const segments = marks.slice(1).map(([end,x,y],i) => {
    const [start,u,v] = marks[i]!;
    const [before,bx,by] = marks[i-1] ?? marks[i]!;
    const [after,ax,ay] = marks[i+2] ?? marks[i+1]!;
    const incoming = i === 0 ? 0 : (end-start)/(end-before);
    const outgoing = i+2 === marks.length ? 0 : (end-start)/(after-start);
    return {end, at(count: number) {
      const t = (count-start)/(end-start);
      const a = t*(1-t)**2*incoming, b = t*t*(t-1)*outgoing;
      return {
        x: u+(x-u)*blend(t)+a*(x-bx)+b*(ax-u),
        y: v+(y-v)*blend(t)+a*(y-by)+b*(ay-v),
      };
    }};
  });
  return (count: number) => segments.find(s => count <= s.end)!.at(count);
}

const leaderRoute = route(lead);
const followerRoute = route(follow);
const leaderTurns: Turn[] = [
  [10.5,12,90],[14.1,16,-90],[18.3,20.7,-180],[20.7,23.5,-270],
  [28.4,31.3,-270],[34.5,36,90],
  [40.7,43.6,-180],[44,47.5,-450],
  [51,52.4,45],[53,55,-90],[56.6,58.7,-180],[59.5,61,45],
  [61.6,63,52],[63,65,-52],
];
const followerTurns: Turn[] = [
  [10.5,12,-90],[12.2,15.5,-270],[18.3,20.7,-180],[22,23.6,-90],
  [24.6,27.2,-180],[28.8,31.9,-315],[38.5,40,-45],
  [40.9,43.8,-180],[45,47.9,-315],
  [52.4,55.8,-225],[58.4,60.7,-90],[61.5,64.7,180],
];

// Integrate a turn with a short acceleration and braking phase. The middle
// carries a steady angular velocity even when the turn exceeds a revolution.
function heading(turns: Turn[], count: number) {
  let angle = 0;
  for (const [start,end,degrees] of turns) {
    if (count <= start) break;
    if (count >= end) { angle += degrees; continue; }
    const t = (count-start)/(end-start), ramp = 0.21;
    const distance = t < ramp ? t*t/(2*ramp)
      : t > 1-ramp ? 1-ramp-(1-t)**2/(2*ramp) : t-ramp/2;
    return angle + degrees*distance/(1-ramp);
  }
  return angle;
}

export const congoContacts = [0,2,2.5,3] as const;
export function congoFrame(time: number): LiveFrame {
  const c = 1+Math.max(0,Math.min(time,16))*4;
  const beat = (c-1)%4;
  const weight = countedSupport(beat,congoContacts,4,0.22,-1);
  const event = (a:number,b:number,d:number,e:number) =>
    blend((c-a)/(b-a))*(1-blend((c-d)/(e-d)));
  // A spring on every beat, including the second half of the long left support.
  const spring = (1+Math.cos(2*Math.PI*beat))/2;
  const play = event(57.7,58.9,59.15,60.2);
  const catchPartner = event(61,62,62.3,63.4);
  const dancers: Dancer[] = [true,false,true,false].map((leader,slot) => {
    const sign = slot<2 ? 1 : -1;
    const p = (leader ? leaderRoute : followerRoute)(c);
    const turns = leader ? leaderTurns : followerTurns;
    const angle = heading(turns,c);
    // Look across before the chase, release the look during the pivot and
    // pick it up on the other shoulder. Never chase a bearing behind the head.
    // The follower spots the leader through the turn. Tie that shift to
    // actual winding so the eyes cannot reverse as the body decelerates.
    const chase = leader
      ? 44*event(38.7,39.8,39.9,40.7)-38*event(42.4,43.5,44.1,45.1)
      : event(38.7,40,43.9,44.9)*(-44+82*Math.max(0,Math.min(1,(-1170-angle)/180)));
    const gazeAngle = 48*event(26.4,27.4,28,29) + chase
      + (leader ? 54*play - 24*event(54.5,55.6,56,57) : 0);
    const lean = leader ? play : 0;
    return {
      id:'ABCD'[slot]!, slot, role:leader?'leader':'follower',
      x:sign*p.x, y:sign*p.y, angle:angle+(slot<2?0:180), gazeAngle, weight,
      hipAngle: (heading(turns,c+0.12)-angle)*0.55,
      bodyLean:{x:2.5*lean,y:-1.6*lean-1.2*catchPartner},
      sink:0.46*spring+0.24*lean+0.32*catchPartner,
    };
  });
  const hands: HandReach[] = [];
  const partners = 1-blend((c-14.9)/1.3)+blend((c-60.5)/0.8);
  const touch = event(17.5,18.5,19,19.8);
  for (const i of [0,2]) {
    if (partners>0) hands.push({dancers:[i,i+1],reach:partners,arch:26*event(11.7,13,14.4,15.7)});
    if (touch>0) hands.push({dancers:[i,3-i],reach:touch});
  }
  return {dancers,hands,weight,section:Math.min(3,Math.floor((c-1)/16))};
}

const figures = [
  ['Advance','Walk towards the opposite couple, keeping your partner’s hand.'],
  ['Retreat','Back away together and spring forward on the last step.'],
  ['Advance','Approach again and turn to face your partner.'],
  ['Pastourelle','Change sides. The follower turns under the joined hands as the leader passes inside.'],
  ['Palms','Meet the opposite dancer with a light palm touch.'],
  ['Open','Turn away to the left and come round to face your partner.'],
  ['Tiroir','Change sides again. The leader passes behind the follower.'],
  ['Turn','Turn left. Followers look across the diagonal.'],
  ['Diagonal','Followers pass left shoulders as leaders travel up the short sides.'],
  ['Cross','Leaders pass right shoulders behind the followers.'],
  ['Chase','Travel beside your counterpartner and turn left to look back at them.'],
  ['Turn','Leaders turn left once and a quarter. Followers turn later and lead off diagonally.'],
  ['Diagonal','Followers cross first while leaders round the outside.'],
  ['Home','Leaders cross back. Followers turn to pass behind their partners.'],
  ['Play','Leaders lean towards each other, right sides together. Followers sweep behind.'],
  ['Reunite','Face your partner, take hands and spring back into place.'],
] as const;
const sections = ['Partners','Counterpartners','Outward','Return'].map((name,i) => ({
  name, start:i*4, duration:4, detail:figures.slice(i*4,i*4+4).map(([title])=>title).join(', '),
}));
const phrase: Phrase = {
  kind:'sequence', name:'Congo de Captieux',
  parts:sections.map(({name,start})=>({
    kind:'sequence', name, parts:figures.slice(start,start+4).map(([title,detail])=>({
      kind:'sequence', name:title, detail, parts:[
        {kind:'action',name:'Left',beats:2},{kind:'action',name:'Right',beats:0.5},
        {kind:'action',name:'Left',beats:0.5},{kind:'action',name:'Right',beats:1},
      ],
    })),
  })),
};
export const congoDance: Dance = {
  id:'congo-de-captieux', title:'Congo de Captieux', aliases:['Congo'], origin:'Captieux, Gascony, France',
  category:'set', roles:true, duration:16, millisecondsPerPhrase:2000, contacts:congoContacts,
  description:'Two couples exchange places, chase their opposite dancers and find their way back to their partners.',
  sections, phrases:figures.map(([,detail])=>detail),
  structure:{phrase,note:'Sixteen rondeau steps. Rise on the long left support, then step right, left, right.'},
  guides:'<path class="guide" d="M-36 62V-62H36V62Z"/>', viewBox:'-125 -126 250 252',
  note:'Two facing couples, 64 beats.',
  sources:'<a href="https://www.dansetrad.fr/fiches/fiches_pdf/Congo_de_Captieux.pdf">Notation by Olivier Pécheux</a> <a href="https://www.youtube.com/watch?v=M0vr8fQoyCQ">Frisse Folk demonstration</a> <a href="https://www.youtube.com/watch?v=ZHovppdfZBk">Gennetines workshop</a>',
  frame:congoFrame,
};
