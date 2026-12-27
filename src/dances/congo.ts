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
  [12,-37,37],[13,-20,26],[13.95,3,18],[16,34,58],[17,37,49],[19.25,41,22],
  [20,44,24],[22.7,40,61],[24,27,65],
  // Return behind the partner and wind into the short side.
  [25.3,1,66],[27.1,-32,45],[28.2,-40,42],[30,-36,62],[31.5,-39,63],
  [33,-49,39],[35,-57,1],[36.5,-43,-8],
  // Right shoulder pass, chase, then circle over the supporting foot.
  [38.4,-3,-18],[40,32,-10],[41,41,-18],[43.4,40,-60],
  [44.35,30,-66],[45.5,29,-54],[47,40,-53],[48,47,-46],
  [50,57,-12],[51.5,46,9],[53,19,12],[55,-21,53],[56,-34,61],
  [57,-30,49],[58.65,-16,16],[59.5,-13,13],
];
const follow: Mark[] = [
  ...approach.map(([c,x,y]): Mark => [c,-x,y]),
  [12,37,37],[13,21,49],[13.95,-3,58],[16,-34,58],[17,-35,49],[19.25,-31,22],
  [20,-28,24],[22.7,-38,48],[24,-28,43],
  [25.3,-1,31],[27.1,30,18],[28.2,40,19],[30,43,44],[31.5,40,58],
  // Travel diagonally before the downbeat. Leave the middle to the leaders.
  [33,31,36],[35.3,17,-16],[37,-14,-47],[39,-36,-66],
  [40.5,-42,-58],[43.4,-40,-22],[44.2,-34,-23],[45.5,-31,-42],[46.5,-40,-43],
  [48,-35,-29],[49,-23,-10],[50.5,-13,18],[52.5,16,43],[54.5,41,61],
  [56,40,70],[57,20,82],
];

// In the Frisse Folk finish the leaders turn out to meet their partners.
// In the written finish the followers complete a loop and meet them inside.
const outside = [
  route([...lead,[61,-22,28],[62,-25,44],[63,-21,48],[63.8,-17,54],[64.4,-21,60],[65,-36,62]]),
  route([...follow,[58.7,-8,87],[60,-23,98],[61,-22,94],[62,-21,83],
    [63,1,76],[63.8,14,66],[64.4,20,64],[65,36,62]]),
] as const;
const inside = [
  route([...lead,[60.1,-19,25],[61,-36,60],[61.65,-39,66],[62.5,-36,61],
    [63.6,-25,55],[64.25,-27,60],[65,-36,62]]),
  route([...follow,[58.4,-21,91],[59.3,-52,73],[60,-63,43],[60.5,-56,23],
    [61,-36,14],[61.65,-29,19],[62.5,-17,27],[63.6,10,49],[64.25,24,61],[65,36,62]]),
] as const;

// Tangents use the approach and departure on either side of a mark. A dancer
// can round a corner without stopping on both axes at once.
function route(marks: Mark[]) {
  const segments = marks.slice(1).map(([end,x,y],i) => {
    const [start,u,v] = marks[i]!;
    const [before,bx,by] = marks[i-1] ?? marks[i]!;
    const [after,ax,ay] = marks[i+2] ?? marks[i+1]!;
    // Both routes carry forward velocity across the downbeat of the next cycle.
    const incoming = i === 0 ? 0 : (end-start)/(end-before);
    const outgoing = i+2 === marks.length ? 0 : (end-start)/(after-start);
    const startY = i === 0 ? -8*(end-start) : incoming*(y-by);
    const endY = i+2 === marks.length ? -8*(end-start) : outgoing*(ay-v);
    return {end, at(count: number) {
      const t = (count-start)/(end-start);
      const a = t*(1-t)**2, b = t*t*(t-1);
      return {
        x: u+(x-u)*blend(t)+a*incoming*(x-bx)+b*outgoing*(ax-u),
        y: v+(y-v)*blend(t)+a*startY+b*endY,
      };
    }};
  });
  return (count: number) => segments.find(s => count <= s.end)!.at(count);
}

// A single travelling turn links the palm touch to the exchange. Stepping
// back instead removes one revolution from each role before the same pass.
const followerChase: Turn = [40.9,43.8,-180];
function score(stepBack: boolean, loopInside: boolean) {
  const leader: Turn[] = [
    [10.5,12,90],[14.1,16,-90],stepBack ? [21.5,24.3,-90] : [18.75,24.6,-450],
    [28.4,31.3,-270],[34.5,36,90],[40.6,43.45,-180],[43.65,47.25,-450],
    [51,52.4,45],[53,55,-90],[56.9,59.15,-180],
  ];
  const follower: Turn[] = [
    [10.5,12,-90],[12.2,15.5,-270],stepBack ? [21.5,23.8,90] : [18.75,23.8,-270],
    [24.5,27,-180],[28.8,31.9,-315],[38.5,40,-45],followerChase,[45,47.9,-315],
    [52.4,55.8,-225],
  ];
  if (loopInside) {
    leader.push([59.55,61,45],[61.2,63.85,87],[63.85,65,-87]);
    follower.push([58.15,60.9,-90],[61.15,63.85,87],[63.85,65,93]);
  } else {
    leader.push([59.45,61.2,-135],[61.9,64.23,-90],[64.23,65,-90]);
    follower.push([58.5,60.9,90],[61.9,64.23,-90],[64.23,65,90]);
  }
  return {paths:loopInside ? inside : outside, leader, follower};
}
const scores = {
  outside:[score(false,false),score(true,false)],
  inside:[score(false,true),score(true,true)],
} as const;

// Integrate a turn with a short acceleration and braking phase. The middle
// carries a steady angular velocity even when the turn exceeds a revolution.
function fraction(count: number, [start,end]: Turn) {
  const t = Math.max(0,Math.min(1,(count-start)/(end-start))), ramp = 0.21;
  const distance = t < ramp ? t*t/(2*ramp)
    : t > 1-ramp ? 1-ramp-(1-t)**2/(2*ramp) : t-ramp/2;
  return distance/(1-ramp);
}
function heading(turns: Turn[], count: number) {
  let angle = 0;
  for (const turn of turns) {
    if (count <= turn[0]) break;
    angle += turn[2]*fraction(count,turn);
  }
  return angle;
}

export const congoContacts = [0,2,2.5,3] as const;
export function congoFrame(time: number): LiveFrame {
  return congoVariantFrame(time,false,false);
}

export function congoVariantFrame(time: number, stepBack: boolean, loopInside: boolean): LiveFrame {
  const variant = scores[loopInside ? 'inside' : 'outside'][stepBack ? 1 : 0];
  const c = 1+Math.max(0,Math.min(time,16))*4;
  const beat = (c-1)%4;
  const weight = countedSupport(beat,congoContacts,4,0.22,-1);
  const event = (a:number,b:number,d:number,e:number) =>
    blend((c-a)/(b-a))*(1-blend((c-d)/(e-d)));
  // A spring on every beat, including the second half of the long left support.
  const spring = (1+Math.cos(2*Math.PI*beat))/2;
  const play = event(58,59.1,59.5,60.5);
  // Purple at Boombal and green at Frisse Folk clear the floor while
  // both hands are still engaged. The inside route uses a grounded wheel.
  const brace = event(62.15,63.1,63.24,63.65);
  const rise = loopInside ? 0 : event(63.42,64.12,64.12,64.94);
  // Let the landing settle into the next advance across the loop boundary.
  const landing = loopInside ? 0 : blend((c-64.6)/0.4) + 1-blend((c-1)/0.45);
  const dancers: Dancer[] = [true,false,true,false].map((leader,slot) => {
    const sign = slot<2 ? 1 : -1;
    const p = variant.paths[leader ? 0 : 1](c);
    const turns = leader ? variant.leader : variant.follower;
    const angle = heading(turns,c);
    // Look across before the chase, release the look during the pivot and
    // pick it up on the other shoulder. Never chase a bearing behind the head.
    // The follower spots the leader through the turn. Tie that shift to
    // actual winding so the eyes cannot reverse as the body decelerates.
    const chase = leader
      ? 60*event(38.6,39.75,40,40.85)-54*event(42.3,43.6,44.1,45.2)
      : event(38.7,40,43.9,44.9)*(-60+114*fraction(c,followerChase));
    const gazeAngle = 68*event(26.1,27.15,27.8,28.95) + chase
      + (leader ? 58*event(57.85,59,59.25,60.8) - 48*event(54.25,55.8,56.9,58.25) : 0);
    const lean = leader ? play : 0;
    const elevation = leader ? 0 : rise;
    return {
      id:'ABCD'[slot]!, slot, role:leader?'leader':'follower',
      x:sign*p.x, y:sign*p.y, angle:angle+(slot<2?0:180), gazeAngle, weight:weight*(1-elevation), elevation,
      hipAngle: (heading(turns,c+0.12)-angle)*0.55,
      bodyLean:{x:2.5*lean,y:-1.6*lean-1.2*brace},
      sink:(0.46*spring+0.24*lean+0.4*brace)*(1-rise)+0.2*landing,
    };
  });
  const hands: HandReach[] = [];
  const partners = 1-blend((c-14.9)/1.3)+blend((c-61)/0.95);
  const secondHand = loopInside ? event(61.55,62.35,63.85,64.45) : event(61.55,62.35,64.36,64.91);
  const touch = event(17.6,18.6,19.65,20.25);
  for (const i of [0,2]) {
    if (partners>0) hands.push({dancers:[i,i+1],reach:partners,arch:26*event(11.7,13,14.4,15.7),secondHand});
    if (touch>0) hands.push({dancers:[i,3-i],reach:touch});
  }
  return {dancers,hands,weight,section:Math.min(3,Math.floor((c-1)/16))};
}

const figures = [
  ['Advance','Walk towards the opposite couple, keeping your partner’s hand.'],
  ['Retreat','Back away together and spring forward on the last step.'],
  ['Advance','Approach again and turn to face your partner.'],
  ['Underarm','Pastourelle. Change sides. The follower turns under the joined hands as the leader passes inside.'],
  ['Palms','Meet the opposite dancer with a light palm touch.'],
  ['Separate','Move apart and face your own partner for the exchange.'],
  ['Pass','Tiroir. Change sides again. The leader passes behind the follower.'],
  ['Turn','Turn left. Followers look across the diagonal.'],
  ['Diagonal','Followers pass left shoulders as leaders travel up the short sides.'],
  ['Cross','Leaders pass right shoulders behind the followers.'],
  ['Chase','Travel beside your counterpartner and turn left to look back at them.'],
  ['Turn','Leaders turn left once and a quarter. Followers turn later and lead off diagonally.'],
  ['Diagonal','Followers cross first while leaders round the outside.'],
  ['Cross','Leaders cross back. Followers turn along the outside.'],
  ['Lean','Leaders lean towards each other, right sides together. Followers travel around the outside.'],
  ['Reunite','Face your partner, take hands and spring back into place.'],
] as const;
const sections = ['Partners','Opposites','Outward','Return'].map((name,i) => ({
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
