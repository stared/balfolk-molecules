import type { Dance } from '../model.ts';
import type { Dancer, HandReach } from '../model.ts';
import { defaultPairCount, maxPairCount } from './chapelloise.ts';
import { couplePhrase } from './structures.ts';
import { blend, countedSupport } from '../engine/rhythm.ts';
import { stepFlow, stepTravel } from '../engine/step-travel.ts';

type Kind = 'waltz' | 'schottische' | 'mazurka';
const contacts = {
  waltz: [0, 1, 2, 3, 4, 5],
  schottische: [0, 0.5, 1, 2, 2.5, 3, 4, 5, 6, 7],
  mazurka: [0, 2, 3, 4, 5, 6, 8, 9, 10, 11],
};

// Integral of a positive, periodic velocity: strongest drive on ONE, then coast.
// The exact velocity curve is an illustrative accent, not measured technique.
function waltzFlow(bars: number): number {
  const phase = bars % 1, tau = Math.PI * 2, peak = 0;
  return bars + 0.35 / tau * (Math.sin(tau * (phase-peak)) - Math.sin(-tau*peak));
}

// Three supports on 1 & 2: drive each short step and the longer third step.
function chasse(phase: number): number {
  const u = Math.max(0, Math.min(1, phase));
  const onset = u < 0.25 ? 0 : u < 0.5 ? 0.25 : 0.5;
  const interval = onset < 0.5 ? 0.25 : 0.5;
  const travel = onset + interval * stepFlow((u-onset)/interval, 1, 0.35, 0);
  // Only soften the reversal, rather than easing over the entire chasse and
  // delaying its first step until the following contact.
  return stepTravel(travel * 2, 2, 1, 0, 0);
}
/** How a couple dances the part that differs between films; docs/variations.md lists them.
 * Waltz: `straight`, a bar forward and a bar back. Schottische: on the four steps
 * the follower turns under the `arm`, or nobody turns (`straight`). Mazurka:
 * hardly any turn (`straight`), or `three` mazurka steps before one walk. */
export type CoupleWay = 'straight' | 'arm' | 'three';
// Three mazurka steps and one walk change weight nine times: the next time
// round starts on the other foot, so the supports are counted over two cycles.
const threeContacts = [0, 2, 3, 5, 6, 8, 9, 10, 11];
const contactsOf = (kind: Kind, way?: CoupleWay) => way === 'three' ? threeContacts : contacts[kind];

/** One mazurka step or one walk in each bar. Turns clockwise are positive. */
function mazurkaMotion(cycle: number, time: number, way?: CoupleWay) {
  const beat = time*3, bar = Math.min(3, Math.floor(time)), phase = time-bar;
  const walk = (start: number) => stepTravel(beat-start, 3, 1, 0.35, 0);
  const walks = way === 'three' ? [9] : [3, 9], walkingBar = walks.includes(bar*3);
  // Sinking is a body cue, not forward travel. Transfer to the other leg on 3.
  const close = 1-blend((phase-2/3)/(1/3));
  const sink = walkingBar ? 0 : blend(phase/0.35)*close;
  // The leader's left foot leads, then the right.
  const side = (way === 'three' ? cycle % 2 === 0 : bar < 2) ? 1 : -1;
  const shift = walkingBar ? 0 : 3*side*blend(phase/0.4)*close;
  // At balls couples stay or turn back a little on the first walk. The turn round starts
  // as they rise from the next mazurka step and settles only after the next ONE.
  const round = (at: number) => 45*blend((at-8.2)/1.8) + 360*stepTravel(at-9, 4, 1, 0.35, 0);
  const turn = way === 'straight' ? 0 : way === 'three' ? cycle*Math.PI + Math.PI*walk(9)
    : cycle*Math.PI*2 + Math.PI/180*(-45*walk(3) + round(beat) + (cycle > 0 ? round(beat+12)-405 : 0));
  return {travel: 0.07*(cycle*walks.length + walks.reduce((sum, start) => sum+walk(start), 0)), turn, sink, shift};
}

/** Even spacing is a teaching layout; turns and travel distances are schematic. */
export function coupleFrame(kind: Kind, time: number, cycle = 0, pairs = defaultPairCount, way?: CoupleWay) {
  if (!Number.isInteger(pairs) || pairs < 1 || pairs > maxPairCount) throw new RangeError('Invalid pair count');
  const duration = kind === 'waltz' ? 2 : 4;
  const counts = kind === 'schottische' ? 2 : 3;
  const t = Math.max(0, Math.min(duration, time));
  const beat = t * counts;
  const sequence = contactsOf(kind, way), rounds = sequence.length % 2 ? 2 : 1;
  // At the endpoint use the next cycle's first contact, including its incoming support.
  const length = duration * counts, localBeat = (beat + cycle % rounds * length) % (rounds * length);
  const transferTime = kind === 'mazurka' ? 0.6 : 0.22;
  const weight = countedSupport(localBeat, rounds === 1 ? sequence : [...sequence, ...sequence.map(contact => contact + length)], rounds * length, transferTime, -1);
  const absolute = cycle * duration + t;
  // On an SVG floor decreasing polar angle means anticlockwise travel.
  // Preserve the stronger first beat of the waltz while each of its three
  // supports contributes to body travel and rotation.
  const waltz = waltzFlow(stepFlow(absolute*3, 1, 0.18, 0)/3);
  let travel = waltz * 0.13;
  let turn = waltz * Math.PI;
  let sink = 0;
  /** Small movements of the couple, along the leader's left and forward. */
  let shift = 0, forward = 0;
  /** Share of the turn under the arm. */
  let under = 0, open = 0;
  if (kind === 'waltz' && way === 'straight') {
    // The leader looks along the line of dance: a bar forward, a bar back.
    travel = 0; turn = -Math.PI / 2;
    forward = 14 * (stepTravel(beat, 3, 1, 0.3, 0) - stepTravel(beat - 3, 3, 1, 0.3, 0));
  }
  if (kind === 'schottische') {
    // Four alternating supports carry one flowing pivot, not four separate turns.
    // At this tempo four main beats equal eight half-beat counts.
    const pivot = stepTravel(beat-4, 4, 1, 0.4, 0);
    const along = way === 'straight' ? 0.10 : 0.30;
    travel = cycle * along + (t < 1 ? 0.10 * chasse(t) : t < 2 ? 0.10 * (1-chasse(t-1)) : along * pivot);
    turn = way ? 0 : cycle * Math.PI * 2 + Math.PI * 2 * pivot;
    if (way === 'arm') { under = pivot; open = blend((beat-4)/0.8) * (1-blend((beat-7.1)/0.9)); }
  } else if (kind === 'mazurka') {
    const motion = mazurkaMotion(cycle, t, way);
    travel = motion.travel;
    turn = motion.turn;
    sink = motion.sink;
    shift = motion.shift;
  }
  // Body circles have radius 14: a 29-unit spacing leaves just a narrow gap.
  const partnerRadius = kind === 'mazurka' ? 14.5 : 19;
  const dancers: Dancer[] = [];
  const hands: HandReach[] = [];
  for (let pair = 0; pair < pairs; pair++) {
    const theta = pair * Math.PI * 2 / pairs - Math.PI / 2 - travel;
    const orientation = theta + turn;
    // The leader faces along `orientation`, with the left a quarter turn before it.
    const center = {
      x: 158 * Math.cos(theta) + shift * Math.sin(orientation) + forward * Math.cos(orientation),
      y: 158 * Math.sin(theta) - shift * Math.cos(orientation) + forward * Math.sin(orientation),
    };
    for (let role = 0; role < 2; role++) {
      const side = role === 0 ? -1 : 1;
      dancers.push({
        id: String.fromCharCode(65 + pair * 2 + role), slot: pair * 2 + role,
        x: center.x + side * (partnerRadius + 3 * open) * Math.cos(orientation),
        y: center.y + side * (partnerRadius + 3 * open) * Math.sin(orientation),
        angle: orientation * 180 / Math.PI + (role === 0 ? 90 : 270 + 720 * under),
        role: role === 0 ? 'leader' : 'follower', weight: role === 0 ? weight : -weight, sink,
      });
    }
    hands.push({ dancers: [pair*2, pair*2+1], reach: 1 - open, shoulderHold: 0 });
    // The leader's left and the follower's right hand, up over the follower's head.
    if (way === 'arm') hands.push({ dancers: [pair*2, pair*2+1], reach: open, arch: -16 * open });
  }
  return { dancers, hands, weight, section: kind === 'waltz' ? 0 : kind === 'schottische' ? (t < 2 ? 0 : 1) : way === 'three' ? (t < 3 ? 0 : 1) : Math.min(3, Math.floor(t)) };
}

const shared = {
  roles: true, progression: 0, category: 'couple',
  guides: '<circle class="guide" r="158"/>',
} as const;
const schematic = ' Partners stay together. Speed changes make the step accents visible; their strength, spacing and turn amounts are illustrative; the link suggests a closed hold. Foot dots show support, not foot placement or vertical lift.';
// The animation's cycle-wide contacts, split into the timeline's per-phrase counts.
const phraseContacts = (kind: Kind, phrases: number, counts: number, way?: CoupleWay) => Array.from({length: phrases}, (_, phrase) =>
  contactsOf(kind, way).filter(beat => Math.floor(beat / counts) === phrase).map(beat => beat - phrase * counts));
/** The dance with one part chosen: its movement, and its parts as the timeline names them. */
const varied = (kind: Kind, way: CoupleWay): Partial<Dance> => ({
  frame: (time, cycle, pairs) => coupleFrame(kind, time, cycle, pairs, way),
  structure: { phrase: couplePhrase(kind, way), note: 'Dance phrases in musical beats; not the structure of a particular recording.' },
});
export const coupleDances: Dance[] = [
  {
    ...shared, id: 'waltz', title: 'Waltz', aliases: ['Valse'], origin: 'Austria and southern Germany',
    description: 'Several couples turn clockwise while travelling anticlockwise around the floor.',
    duration: 2, countsPerPhrase: 3, millisecondsPerPhrase: 1800, phraseContacts: phraseContacts('waltz', 2, 3),
    sections: [{ name: 'Turning waltz', start: 0, duration: 2, detail: 'Drive on ONE, glide through two–three; three steps per half-turn.' }],
    phrases: ['Left · right · left — half-turn', 'Right · left · right — half-turn'],
    note: 'ONE–two–three · Push, glide, settle · Same partner.',
    sources: '<a href="https://www.accrofolk.net/danses-folks/valse" target="_blank" rel="noreferrer">Waltz steps: AccroFolk</a> · <a href="https://www.dancesport.org.au/accreditation/candidate_info/adj_principles.pdf" target="_blank" rel="noreferrer">First-step drive: DanceSport Australia</a> (Viennese waltz technique; used here as a movement cue).' + schematic,
    frame: (time, cycle, pairs) => coupleFrame('waltz', time, cycle, pairs),
    options: [{ key: 'turn', label: 'Without turning', ways: [{ value: 'none', label: 'Without turning' }] }],
    vary: () => ({ ...varied('waltz', 'straight'),
      description: 'Several couples waltz without turning, a small bar forward and a small bar back.',
      sections: [{ name: 'Waltz forward and back', start: 0, duration: 2, detail: 'The leader goes a small bar forward, then a small bar back; nobody turns.' }],
      phrases: ['Left · right · left: forward', 'Right · left · right: back'] }),
  },
  {
    // Origin accounts differ. AccroFolk: “d'origine incertaine, elle serait allemande ou hongroise”
    // (https://www.accrofolk.net/index.php/danses-folks/34-scottish); English Wikipedia: Bohemia, uncited.
    ...shared, id: 'schottische', title: 'Schottische', aliases: ['Scottish'], origin: 'Central Europe',
    description: 'Several couples step sideways and back, then turn together around the floor.',
    duration: 4, countsPerPhrase: 2, millisecondsPerPhrase: 1250, phraseContacts: phraseContacts('schottische', 4, 2),
    sections: [{ name: 'Sideways', start: 0, duration: 2, detail: 'Left–right–left, then right–left–right: 1 & 2, 3 & 4.' }, { name: 'Turn', start: 2, duration: 2, detail: 'Four steps across four main beats (eight half-beat counts). A continuous pivot is shown; this section also admits improvised figures.' }],
    phrases: ['LEFT–close–LEFT · 1 & 2', 'RIGHT–close–RIGHT · 3 & 4', 'Flow through the turn · 5 6', 'Continue the turn · 7 8'],
    note: 'Left, left · right, right · Flow through four steps · Same partner.',
    sources: '<a href="https://www.accrofolk.net/danses-folks/scottish" target="_blank" rel="noreferrer">Schottische steps: AccroFolk</a> · Eight main beats per cycle, equivalent to sixteen half-beat counts. Four steps fill the second half. A smooth pivot is one example; improvised figures can fill the same time.' + schematic,
    frame: (time, cycle, pairs) => coupleFrame('schottische', time, cycle, pairs),
    options: [{ key: 'steps', label: 'Four steps', usual: 'Turn together', ways: [{ value: 'arm', label: 'Turn under the arm' }, { value: 'straight', label: 'No turn' }] }],
    vary: chosen => chosen.get('steps') === 'arm'
      ? { ...varied('schottische', 'arm'), description: 'Several couples step sideways and back, then the follower turns twice under the arm.',
        phrases: ['LEFT–close–LEFT · 1 & 2', 'RIGHT–close–RIGHT · 3 & 4', 'Follower turns under the arm · 5 6', 'A second turn · 7 8'] }
      : { ...varied('schottische', 'straight'), description: 'Several couples step sideways and back, then take four steps without turning.',
        phrases: ['LEFT–close–LEFT · 1 & 2', 'RIGHT–close–RIGHT · 3 & 4', 'Step, step · 5 6', 'Step, step · 7 8'] },
  },
  {
    ...shared, id: 'mazurka', title: 'Mazurka', origin: 'Poland; balfolk adaptation',
    description: 'Several couples dance a small mazurka step, walk while turning back a little, then a mazurka step to the other side and a walk all the way round.',
    duration: 4, countsPerPhrase: 3, millisecondsPerPhrase: 2000, phraseContacts: phraseContacts('mazurka', 4, 3),
    sections: [
      { name: 'Weight shift', start: 0, duration: 1, detail: 'Small weight shift onto the left; soften through ONE–TWO, transfer to the right on three.' },
      { name: 'Small steps', start: 1, duration: 1, detail: 'Left, right, left, turning back a little to the left in close embrace.' },
      { name: 'Weight shift', start: 2, duration: 1, detail: 'Small weight shift onto the right; soften through ONE–TWO, transfer to the left on three.' },
      { name: 'Small steps', start: 3, duration: 1, detail: 'Right, left, right, turning to the right, all the way round; the turn settles after the next ONE.' },
    ],
    phrases: ['Sink ONE–TWO · transfer on three', 'Left · right · left: a little back', 'Sink ONE–TWO · transfer on three', 'Right · left · right: all the way round'],
    note: 'Sink ONE–TWO, shift on three · Then three small steps in close embrace.',
    sources: 'This interpretation follows the requested ONE–TWO sink, transfer on three, then three travelling steps. The turns follow films from balls and lessons: a little back on the first walk, then all the way round the other way; <a href="https://www.accrofolk.net/danses-folks/mazurka" target="_blank" rel="noreferrer">AccroFolk</a> writes one turn and a quarter. Many couples turn less, or rest for a while. A slight contraction of the body circle indicates sinking; it is a top-view cue, not body size. Close embrace with small steps.' + schematic,
    frame: (time, cycle, pairs) => coupleFrame('mazurka', time, cycle, pairs),
    options: [{ key: 'walk', label: 'Walks', usual: 'Back, then round', ways: [{ value: 'still', label: 'Hardly turning' }, { value: 'three', label: 'One in four bars' }] }],
    vary: chosen => chosen.get('walk') === 'still'
      ? { ...varied('mazurka', 'straight'), description: 'Several couples take a small mazurka step, then walk without turning, to one side and the other.',
        phrases: ['Sink ONE–TWO · transfer on three', 'Left · right · left', 'Sink ONE–TWO · transfer on three', 'Right · left · right'],
        sections: coupleDances.find(({ id }) => id === 'mazurka')!.sections.map(section => section.name === 'Small steps' ? { ...section, detail: 'Three small steps in close embrace, without turning.' } : section) }
      : { ...varied('mazurka', 'three'), description: 'Several couples take three mazurka steps to one side, then walk half a turn round; the next time to the other side.',
        phraseContacts: phraseContacts('mazurka', 4, 3, 'three'),
        sections: [
          { name: 'Mazurka steps', start: 0, duration: 3, detail: 'Three mazurka steps to the same side: sink through ONE–TWO, transfer on three.' },
          { name: 'Walk', start: 3, duration: 1, detail: 'Three steps, half a turn round. The next mazurka steps start on the other foot.' },
        ],
        phrases: ['Sink ONE–TWO · transfer on three', 'The same side again', 'And once more', 'Three steps: half a turn'] },
  },
];
