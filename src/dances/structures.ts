import type { Foot, Phrase } from '../engine/phrase-structure.ts';

// Beat-based scores audited against the references in docs/dance-audit.md.
// These describe the selected variants, not a universal form of each dance.
const action = (name: string, beats: number, detail = ''): Phrase => ({kind:'action',name,beats,detail});
const sequence = (name: string, ...parts: Phrase[]): Phrase => ({kind:'sequence',name,parts});
const repeat = (times: number, phrase: Phrase): Phrase => ({kind:'repeat',times,phrase});
const cycle = (...parts: Phrase[]) => sequence('Cycle', ...parts);
const walk = (name: string, feet: string[]): Phrase => sequence(name, ...feet.map(foot=>action(foot,1)));
// Two visible movement pulses; the intervening support stays one level deeper.
// Direction labels describe travel, while the children name supporting feet.
const lateral = (name: string, first: string, second: string): Phrase[] => [
  sequence(name,action(first,0.5),action(second,0.5)),
  action(name,1,`Step on ${first.toLowerCase()}; ${name.toLowerCase()}.`),
];

const bourreeLines = sequence('Lines',
  repeat(2,action('Forward',2,'One bourrée step; the end dancers cross to the other line.')),
  repeat(2,action('Back',2,'One bourrée step; continue the line change.')));
const bourreeCrossing = sequence('Crossing',
  action('Approach',2,'Outer dancers approach; middle dancers advance.'),
  action('Meet',2,'Outer dancers meet; middle dancers turn a quarter-turn.'),
  action('Pass',2,'Outer dancers pass; middle dancers retreat.'),
  action('Turn',2,'Face the next crossing; middle dancers finish retreating.'));
const chapelloiseWalk = (name: string, direction: string) => sequence(name,
  sequence('Forward',action('Walk',3,`Walk ${direction}.`),
    action('Turn',1,'Keep travelling; turn toward your partner on the fourth step.')),
  sequence('Backward',action('Walk',4,`Continue ${direction}, now walking backwards.`)));
const chapelloiseLateral = (name: string, first: string, second: string) =>
  sequence(name,...lateral(name,first,second));
const circle = sequence('Circle',action('In',4),action('Out',4));
// A foot annotation belongs to an action, even when that action is an entire
// movement (the closing step of Hanter-dro). It never adds a hierarchy level.
const support = (foot: Foot, beats: number, detail: string, name: string = foot): Phrase =>
  ({ kind: 'action', name, beats, foot, detail });
const triple = (name: string, first: Foot, other: Foot, detail: string): Phrase => ({
  ...sequence(name,
    support(first, 0.5, 'Take the first quick step.'),
    support(other, 0.5, 'Change weight halfway through the beat.'),
    support(first, 1, 'Take the third step for a full beat.')),
  detail,
});
const travelLeft = triple('Travel left', 'Left', 'Right', 'Move left on left, right, left. The first two steps share a beat.');
const mazurkaHalf = (first: Foot, other: Foot) => sequence(`${first} lead`,
  {
    ...sequence('Weight shift',
      support(first, 2, `Sink gently on the ${first.toLowerCase()} foot for two beats without travelling.`, 'Lower'),
      support(other, 1, `Shift weight in place onto the ${other.toLowerCase()} foot on the third beat.`, 'Transfer')),
    detail: `Sink on the ${first.toLowerCase()} foot for two beats. Transfer to the ${other.toLowerCase()} foot on three.`,
  },
  {
    ...sequence('Small steps', ...[first, other, first].map(foot =>
      support(foot, 1, `Take a small step on the ${foot.toLowerCase()} foot.`))),
    detail: `Take three small steps starting on the ${first.toLowerCase()} foot.`,
  });
const tzadikSway: Phrase = {
  ...walk('Sway',['Right','Left','Right','Left']),
  detail:'Face the centre and sway right, left, right, left.',
};
const tzadikWalk = sequence('Walk', {
  ...walk('Forward',['Right','Left','Right','Left']),
  detail:'Walk anticlockwise on right, left, right, left.',
}, tzadikSway);
const tzadikRock = (side: 'right' | 'left'): Phrase => {
  const other = side === 'right' ? 'left' : 'right';
  const open = `Step to the ${side} on your ${side} foot.`;
  const cross = `Cross your ${other} foot in front and lean inward.`;
  const recover = `Recover onto your ${side} foot.`;
  return {
    ...sequence(side === 'right' ? 'Rock R' : 'Rock L',
      action('Side',1,open), action('Lean',1,cross), action('Recover',1,recover)),
    detail: [open, cross, recover].join(' '),
  };
};
const tzadikRotation = sequence('Rotation',
  {
    ...sequence('Grapevine',
      sequence('Forward',action('Right',1),action('Left',1)),
      sequence('Back',action('Right',1),action('Left',1))),
    detail:'Step forward on right, left, then backward on right, left. Keep travelling anticlockwise.',
  },
  {...walk('Turn',['Right','Left']), detail:'Turn right on right, left, travelling anticlockwise. Finish facing inward.'},
  tzadikRock('right'), tzadikRock('left'), tzadikSway);
const drumulSide = (name: string): Phrase[] => [
  repeat(2,sequence(name,action('Side',1,`Step ${name.toLowerCase()}.`),action('Close',1))),
  sequence('Stamps',action('Side',1,`One more step ${name.toLowerCase()}.`),
    repeat(2,action('Stamp',1,'Stamp the free foot without transferring weight.')),action('Hold',1)),
];
const drumulHip = sequence('Hip',
  action('Cross',1,'Right across left; twist the hips.'),action('Recover',1,'On left.'),
  action('Open',1,'Right to the side/back; twist the hips.'),action('Recover',1,'On left.'));
const drumulStamps = () => sequence('Stamps',
  repeat(3,action('Stamp',1,'Free right foot; weight stays on left.')),action('Hold',1));

export const danceStructures: Record<string, Phrase> = {
  bourree: cycle(repeat(4,bourreeLines),repeat(4,bourreeCrossing)),
  chapelloise: cycle(chapelloiseWalk('Outward','anticlockwise'),chapelloiseWalk('Return','clockwise'),
    sequence('Exchange',sequence('Spring',chapelloiseLateral('Together','Right','Left'),chapelloiseLateral('Apart','Left','Right')),
      sequence('Swap sides',action('Cross',3,'Follower crosses in front on three steps.'),action('Settle',1))),
    sequence('Progression',sequence('Spring',chapelloiseLateral('Together','Left','Right'),chapelloiseLateral('Apart','Right','Left')),
      sequence('New partner',action('Pass',3,'Follower passes under the arm to the partner behind on three steps.'),action('Settle',1)))),
  cercle: cycle(repeat(2,circle),
    sequence('Followers',action('In',4),action('Out',4)),
    sequence('Leaders',action('In',4,'Turn left at the end.'),action('Meet',4,'Approach the partner originally on your left.')),
    sequence('Partners',action('Swing',16,'Right foot supports; left pushes. Number of revolutions is illustrative.'),
      sequence('Promenade',action('Walk',14),action('Open',2,'Re-form the circle, facing inward.')))),
  waltz: cycle(
    sequence('Left lead',action('Left',1,'Drive on the first beat.'),action('Right',1),action('Left',1)),
    sequence('Right lead',action('Right',1,'Drive on the first beat.'),action('Left',1),action('Right',1))),
  schottische: cycle(
    triple('Travel left', 'Left', 'Right', 'Step left, close with the right foot, then step left again.'),
    triple('Travel right', 'Right', 'Left', 'Step right, close with the left foot, then step right again.'),
    {
      ...sequence('Turn', ...(['Left', 'Right', 'Left', 'Right'] as const).map(foot =>
        support(foot, 1, 'Step through the continuous turn.'))),
      detail: 'Keep turning through four even steps on left, right, left, right.',
    }),
  mazurka: cycle(mazurkaHalf('Left','Right'),mazurkaHalf('Right','Left')),
  'hanter-dro': cycle(repeat(4, sequence('Basic step', travelLeft,
    support('Right', 1, 'Close the right foot slightly behind the left and take weight on it.', 'Close')))),
  'an-dro': cycle(repeat(4, sequence('Basic step', travelLeft,
    triple('In place', 'Right', 'Left', 'Step in place on right, left, right. The first two steps share a beat.')))),
  'tzadik-katamar': cycle(repeat(2,tzadikWalk),repeat(2,tzadikRotation)),
  madison: cycle(
    sequence('Sides',action('Right',4,'Right, left, right to the right; swing the free leg across on four.'),
      action('Left',4,'Left, right, left to the left; swing the free leg across on four.')),
    sequence('Back',action('Steps',3,'Right, left, right backwards.'),action('Lift',1,'Lift the free foot.')),
    sequence('Forward and turn',action('Forward',2,'Left forward, tap right.'),
      action('Prep',1,'Step right. For the big turn, wind up to the right.'),
      action('Turn',1,'Switch feet and turn 90° right, or 270° left with Big turn.'))),
  repasseado: cycle(
    sequence('Ring',action('Claps',4,'Three claps toward the centre; open out on four.'),
      repeat(3,sequence('Greetings',action('Partner',4,'Arms up, snap and hop to your partner on one; turn to the other neighbour.'),
        action('Neighbour',4,'Greet the other neighbour on one; turn back to your partner.'))),
      action('Partner',4,'A last greeting to your partner.')),
    sequence('Crossings',repeat(2,sequence('There and back',
      action('Leaders inside',4,'Change places with the other neighbour on three steps; leaders pass through the middle.'),
      action('On the spot',4,'Step on the spot facing your partner, arms up.'),
      action('Followers inside',4,'Change back; followers pass through the middle.'),
      action('On the spot',4,'Step on the spot facing your partner, arms up.'))))),
  'drumul-dracului': cycle(
    repeat(2,sequence('Travel',...drumulSide('Right'),...drumulSide('Left'))),
    repeat(2,sequence('Crossing',repeat(3,drumulHip),drumulStamps()))),
};
