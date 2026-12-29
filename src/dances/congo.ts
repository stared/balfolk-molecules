import { blend, countedSupport } from '../engine/rhythm.ts';
import type { Phrase } from '../engine/phrase-structure.ts';
import type { Dance, Dancer, HandReach, LiveFrame, Position } from '../model.ts';

// The dance is a list of actions for each role. Counts are the 64 beats, and an
// action that begins before 1 is written at the end of the round. Every action
// runs to its end; a new one may begin while the last one settles. The figures
// follow Pécheux's notation and what twelve filmed groups have in common, as
// described in docs/congo-de-captieux.md. The other couple dances the same half a
// turn round.

/** Travel to a place. `via` bends the path sideways, to pass a shoulder or go round someone. */
type Travel = readonly [from: number, to: number, x: number, y: number, via?: readonly [number, number]];
/** Turn the body, in degrees. Left is negative. */
type Turn = readonly [from: number, to: number, by: number];
type Person = 'opposite' | 'partner' | 'same';
type Look = readonly [from: number, to: number, at: Person];
interface Part { travels: readonly Travel[]; turns: readonly Turn[]; looks: readonly Look[] }

const leader: Part = {
  travels:[
    [3.7,7.4,-19,68],              // back
    [7.7,11.2,-19,21],             // forward
    [11.6,15.2,19,44,[0,-14]],     // inside, the partner goes under the arm
    [15.1,17.9,19,19],             // to the opposite's palms
    [18.3,19.6,25,16],             // aside to the right
    [19.7,23.4,20,73],             // away
    [24,27.9,-20,28,[0,18]],       // back to the first side, behind the partner
    [28,31.4,-20,60],              // turn on the way back
    [32,35.7,-45,-9,[-13,0]],       // up the short side
    [35.6,39.6,28,-6,[0,-13]],      // across behind the followers, right shoulders
    [39.7,43.4,28,-47],            // up, side by side with the opposite
    [43.8,47.6,28,-22],            // turn, coming back down with the opposite
    [47.9,51.7,47,9,[17,0]],       // outside, making room for the followers
    [51.8,55.8,-28,22,[0,3]],      // across behind the followers
    [55.9,59.1,-12,12],            // to the other leader, right sides together
    [59.7,62.3,-19,47],            // to the waiting partner
    [64.5,67.6,-19,21],            // forward
  ],
  turns:[
    [10.2,11.9,90],                // right, to the partner
    [12.7,15.3,-90],
    [18.3,19.5,-45],
    [19.4,24.4,-360],[24.2,26,-45],// round to the partner
    [28.1,31.3,-270],
    [33,35.6,90],                  // right, to the other leader
    [40.4,43,-180],
    [43.7,48.1,-450],              // once and a quarter
    [50,52,45],
    [53.2,55.9,-90],
    [56.2,58.9,-180],
    [59.7,61.9,-135],
    [62.5,64.7,-180],
  ],
  looks:[
    [15,20,'opposite'],[22,25,'partner'],[26.5,30,'opposite'],[33.8,36.2,'same'],
    [37,44.5,'opposite'],[53,60,'same'],[60.5,64.1,'partner'],[64.3,73.5,'opposite'],[74,79,'partner'],
  ],
};

const follower: Part = {
  travels:[
    [3.7,7.4,19,68],
    [7.7,11.2,19,21],
    [11,14.7,-19,44,[0,20]],     // outside, under the arm
    [15.1,17.9,-19,19],
    [18.3,19.6,-12,20],
    [19.7,23.2,-20,73],
    [23.3,27.1,20,12],             // first, across the middle
    [27.9,31.3,20,60],
    [31.4,37.8,-22,-60,[18,-6]],   // the whole diagonal, left shoulders
    [39.7,43.2,-28,7],             // side by side with the opposite
    [43.4,47,-28,-46],
    [47.5,54.2,28,54,[-19,3]],     // the whole diagonal back
    [56,60.4,-17,83,[0,8]],        // round the outside, close to the partner
    [62.2,64.7,19,47,[8,5]],       // the jump
    [64.5,67.6,19,21],
  ],
  turns:[
    [10.2,11.7,-90],
    [11.6,15,-270],
    [18.3,19.5,-45],
    [19.3,21.3,-135],[21.1,23.5,-90],
    [25.6,28.5,-180],
    [28.4,32,-315],
    [36,38,-45],
    [40.2,42.8,-180],
    [43.5,47.3,-315],
    [51.6,56.4,-195],
    [58.4,61,60],
  ],
  looks:[
    [15,20,'opposite'],[22,25,'partner'],[26.5,29,'opposite'],[30.7,35,'same'],
    [37,44,'opposite'],[46.4,51,'same'],[55,64.1,'partner'],[64.3,73.5,'opposite'],[74,78,'partner'],
  ],
};

/** The written ending: the follower goes round behind the leader and meets them from inside. */
const followerInside: Part = {
  ...follower,
  travels:[
    ...follower.travels.filter(([from]) => from<55),
    [55.8,59.4,-46,50,[0,16]],
    [59.2,62.2,-19,13,[-14,-10]],
    [62.2,64.9,19,47,[14,-6]],
    [64.5,67.6,19,21],
  ],
  turns:[...follower.turns.filter(([from]) => from<55),[57.4,60.6,-120],[62.4,64.8,180]],
};
const leaderInside: Part = {
  ...leader,
  travels:leader.travels.map(travel => travel[0]===59.7 ? [59.7,62.6,-19,47,[12,0]] : travel),
  turns:[...leader.turns.filter(([from]) => from<59),[59.9,62,45],[62.5,64.7,0]],
};
/** Step back from the palms without the full turn. */
const stepBackTurns = {
  leader:(turns: readonly Turn[]) => turns.filter(([from]) => from!==19.4),
  follower:(turns: readonly Turn[]) => turns.flatMap((turn): Turn[] =>
    turn[0]===19.3 ? [[19.6,23,135]] : turn[0]===21.1 ? [] : [turn]),
};

/** A step springs off early and settles softly. */
const step = (t: number) => {
  const u = Math.max(0,Math.min(1,t))**0.82;
  return u*u*u*(10-15*u+6*u*u);
};
/** Progress of an action in a repeating round, where the next round is 64 counts later. */
const during = (c: number, from: number, to: number, ease: (t: number) => number) =>
  ease((c-from)/(to-from))+ease((c+64-from)/(to-from));

function place(travels: readonly Travel[], c: number): Position {
  const last = travels.at(-1)!;
  let x = last[2], y = last[3], fromX = x, fromY = y;
  for (const [from,to,toX,toY,via = [0,0]] of travels) {
    const done = during(c,from,to,step), bend = 4*(done%1)*(1-done%1);
    x += (toX-fromX)*done+via[0]*bend; y += (toY-fromY)*done+via[1]*bend;
    fromX = toX; fromY = toY;
  }
  return {x,y};
}
const facing = (turns: readonly Turn[], c: number) =>
  turns.reduce((sum,[from,to,by]) => sum+by*(during(c,from,to,blend)-1),0);

export const congoContacts = [0,2,2.5,3] as const;
export function congoFrame(time: number): LiveFrame {
  return congoVariantFrame(time,false,false);
}

export function congoVariantFrame(time: number, stepBack: boolean, loopInside: boolean): LiveFrame {
  // Count 65 is the downbeat of the next round.
  const c = 1+Math.max(0,Math.min(time,16))*4;
  const beat = (c-1)%4;
  const weight = countedSupport(beat,congoContacts,4,0.22,-1);
  const event = (a:number,b:number,d:number,e:number) =>
    blend((c-a)/(b-a))*(1-blend((c-d)/(e-d)));
  const parts = loopInside ? [leaderInside,followerInside] : [leader,follower];
  const roles = parts.map((part,i) => {
    const turns = !stepBack ? part.turns : stepBackTurns[i===0 ? 'leader' : 'follower'](part.turns);
    return {
      ...place(part.travels,c), angle:facing(turns,c),
      // Degrees per count.
      spin:(facing(turns,c+0.05)-facing(turns,c-0.05))/0.1,
    };
  });
  const bodies = [0,1,2,3].map(slot => {
    const role = roles[slot%2]!, side = slot<2 ? 1 : -1;
    return {...role,x:side*role.x,y:side*role.y,angle:role.angle+(slot<2 ? 0 : 180)};
  });

  // A spring on every beat, including the second half of the long left support.
  const spring = (1+Math.cos(2*Math.PI*beat))/2;
  const lean = event(58.2,59.2,59.6,60.5);
  // Partners brace on 63, then the follower jumps to their own place.
  const brace = event(61.9,62.7,62.8,63.2);
  const rise = loopInside ? 0 : event(62.9,63.5,63.9,64.6);
  const landing = loopInside ? 0 : blend((c-64.5)/0.5)+1-blend((c-1)/0.45);
  const dancers: Dancer[] = bodies.map((body,slot) => {
    const leads = slot%2===0;
    // The eyes stay on that person as far as the neck allows, and come back to
    // the front while the body spins.
    const calm = 1/(1+(body.spin/90)**2);
    const gazeAngle = parts[slot%2]!.looks.reduce((sum,[from,to,at]) => {
      const other = bodies[at==='opposite' ? 3-slot : at==='partner' ? slot^1 : slot^2]!;
      const bearing = Math.atan2(other.x-body.x,body.y-other.y)-body.angle*Math.PI/180;
      const open = (count: number) => blend(count-from+0.5)*(1-blend(count-to+0.5));
      return sum+70*Math.sin(bearing)*(open(c)+open(c+64))*calm;
    },0);
    const elevation = leads ? 0 : rise, leaning = leads ? lean : 0;
    return {
      id:'ABCD'[slot]!, slot, role:leads?'leader':'follower',
      x:body.x, y:body.y, angle:body.angle, gazeAngle, weight:weight*(1-elevation), elevation,
      hipAngle:Math.max(-12,Math.min(12,body.spin*0.06)),
      bodyLean:{x:2.5*leaning,y:-1.6*leaning-1.2*brace},
      sink:(0.46*spring+0.24*leaning+0.4*brace)*(1-rise)+0.2*landing,
    };
  });

  const hands: HandReach[] = [];
  const partners = 1-blend((c-14.2)/0.9)+blend((c-61.4)/0.9);
  const secondHand = event(61.4,62.2,64.1,64.7);
  const touch = event(16.3,17.1,19.3,19.9);
  for (const i of [0,2]) {
    if (partners>0) hands.push({dancers:[i,i+1],reach:partners,arch:26*event(11.4,12.4,13.8,14.8),secondHand});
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
  guides:'', viewBox:'-160 -150 320 300',
  note:'Two facing couples, 64 beats.',
  sources:'<a href="https://www.dansetrad.fr/fiches/fiches_pdf/Congo_de_Captieux.pdf">Notation by Olivier Pécheux</a> <a href="https://www.youtube.com/watch?v=821fuchnscU">J-M Bonin demonstration</a> <a href="https://www.youtube.com/watch?v=M0vr8fQoyCQ">Frisse Folk demonstration</a> <a href="https://www.youtube.com/watch?v=ZHovppdfZBk">Gennetines workshop</a>',
  frame:congoFrame,
};
