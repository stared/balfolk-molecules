import type { Foot, Phrase } from '../engine/phrase-structure.ts';

// Beat-based scores audited against the references in docs/dance-audit.md.
// These describe the selected variants, not a universal form of each dance.
const action = (name: string, beats: number, detail = ''): Phrase => ({kind:'action',name,beats,detail});
const sequence = (name: string, ...parts: Phrase[]): Phrase => ({kind:'sequence',name,parts});
const repeat = (times: number, phrase: Phrase): Phrase => ({kind:'repeat',times,phrase});
const cycle = (...parts: Phrase[]) => sequence('Cycle', ...parts);
const walk = (name: string, feet: string[]): Phrase => sequence(name, ...feet.map(foot=>action(foot,1)));
const bourreeLines = sequence('Lines',
  repeat(2,action('Forward',2,'One bourrée step; the end dancers cross to the other line.')),
  repeat(2,action('Back',2,'One bourrée step; continue the line change.')));
const bourreeCrossing = sequence('Crossing',
  action('Approach',2,'Outer dancers approach; middle dancers advance.'),
  action('Meet',2,'Outer dancers meet; middle dancers turn a quarter-turn.'),
  action('Pass',2,'Outer dancers pass; middle dancers retreat.'),
  action('Turn',2,'Face the next crossing; middle dancers finish retreating.'));
const chapelloiseWalk = (name: string, direction: string) => sequence(name,
  action('Forward',3,`Walk ${direction}.`),
  action('Turn',1,'Keep travelling and turn toward your partner on the fourth step.'),
  action('Backward',4,`Continue ${direction}, now walking backwards.`));
const spring = (name: string, first: Foot, second: Foot) => sequence(name,
  action(first,0.5),action(second,0.5),action(first,1));
const circle = sequence('Everyone',action('In',4),action('Out',4));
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
  sequence(name,action('Side',1),action('Close',1),action('Side',1),action('Close',1),action('Side',1)),
  sequence('Stamps',
    repeat(2,action('Stamp',1,'Stamp the free foot without transferring weight.')),action('Hold',1)),
];
const drumulHip = sequence('Hip',
  action('Cross',1,'Right across left; twist the hips.'),action('Recover',1,'On left.'),
  action('Open',1,'Right to the side/back; twist the hips.'),action('Recover',1,'On left.'));
const drumulStamps = () => sequence('Heels',
  repeat(3,action('Stamp',1,'Free right foot; weight stays on left.')),action('Hold',1));

const greetPartner = action('Partner',4,'Arms up, snap and hop to your partner on one, then turn to the other neighbour.');
const inPlace = action('In place',4,'Step on the spot facing your partner, arms up.');
const across = sequence('Across',action('Swap',4,'Change places with the other neighbour on three steps. Leaders pass through the middle.'),inPlace);
const back = sequence('Back',action('Swap',4,'Change back. Followers pass through the middle.'),inPlace);

export const danceStructures: Record<string, Phrase> = {
  bourree: cycle(repeat(4,bourreeLines),repeat(4,bourreeCrossing)),
  chapelloise: cycle(chapelloiseWalk('Outward','anticlockwise'),chapelloiseWalk('Return','clockwise'),
    sequence('Swap sides',spring('Together','Right','Left'),spring('Apart','Left','Right'),
      action('Cross',3,'Follower crosses in front on three steps.'),action('Settle',1)),
    sequence('Change partners',spring('Together','Left','Right'),spring('Apart','Right','Left'),
      action('Pass',3,'Follower passes under the arm to the partner behind on three steps.'),action('Settle',1))),
  cercle: cycle(repeat(2,circle),
    sequence('Followers',action('In',4),action('Out',4)),
    sequence('Leaders',action('In',4,'Turn left at the end.'),action('Meet',4,'Approach the partner originally on your left.')),
    sequence('Partners',action('Swing',16,'Right foot supports; left pushes. Number of revolutions is illustrative.'),
      action('Promenade',14,'Walk together around the circle.'),action('Open',2,'Re-form the circle, facing inward.'))),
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
  'gavotte-de-grenoble': cycle(repeat(4, sequence('Basic step',
    sequence('Along',
      support('Left', 1, 'Long step left and forward.'), support('Right', 1, 'Pass the right foot.'),
      support('Left', 2, 'Step and stay over the left foot. The free right foot draws a small circle on 4.')),
    sequence('Back',
      support('Right', 1, 'Set the right foot down behind the left.'),
      support('Left', 1, 'Step back on the left. Some step forward here instead.'),
      support('Right', 2, 'Step forward on the right and hang through 8.'))))),
  'tzadik-katamar': cycle(repeat(2,tzadikWalk),repeat(2,tzadikRotation)),
  madison: cycle(
    sequence('Right',action('Three steps',3,'Travel right on right, left, right.'),action('Swing',1,'Swing the free left leg across.')),
    sequence('Left',action('Three steps',3,'Travel left on left, right, left.'),action('Swing',1,'Swing the free right leg across.')),
    sequence('Back',action('Three steps',3,'Right, left, right backwards.'),action('Lift',1,'Lift the free left foot.')),
    sequence('Forward',action('Step',1,'Step forward on the left.'),action('Tap',1,'Tap the right foot without taking weight.'),
      action('Step',1,'Step right. For the big turn, wind up to the right.'),
      action('Turn',1,'Switch feet and turn 90° right, or 270° left with Big turn.'))),
  // One beat is one bar of three-time: three footfalls.
  'bal-limousine': cycle(
    sequence('Circle',repeat(4,{
      ...sequence('Go left',repeat(4,action('Step',2,'Left, right, left travelling; then right, left, right almost on the spot.'))),
      detail:'Hands joined, eight three-steps to the left, every other one closing.'})),
    sequence('Crossings',repeat(8,{
      ...sequence('Partner',
        action('In',2,'Leaders dance two three-steps to the centre. Followers wait in place.'),
        action('Pass',2,'Leaders come back out. Followers turn left across in front to the next leader.')),
      detail:'Followers move on to the next leader on their left.'}))),
  repasseado: cycle(
    sequence('Ring',
      sequence('Opening',action('Claps',4,'Three claps toward the centre. Open out on four.'),greetPartner),
      repeat(3,sequence('Greetings',
        action('Other',4,'Greet the other neighbour on one, then turn back to your partner.'),greetPartner))),
    sequence('Crossings',across,back,across,back)),
  'drumul-dracului': cycle(
    repeat(2,sequence('Travel',...drumulSide('Right'),...drumulSide('Left'))),
    repeat(2,sequence('Crossing',repeat(3,drumulHip),drumulStamps()))),
};
