import { inSets, setGroup } from '../engine/sets.ts';
import { blend, countedSupport } from '../engine/rhythm.ts';
import { stepTravel } from '../engine/step-travel.ts';
import type { Dance, Dancer, LiveFrame, Position } from '../model.ts';

// Repasseado, from Miranda do Douro. Two couples in a small ring, nobody
// holding hands: 32 counts turning as a ring, then 32 counts of crossings.
// Step notes: https://ballifolk.altervista.org/repasseado.html. Counts, the two
// turns of the ring and who passes inside were read beat by beat from the Trad
// Mad Dublin film of the dance (https://www.youtube.com/watch?v=mlELdda0XNE).
// While crossing, everyone rolls the way they travel: moving to their own left
// they turn over the left shoulder, moving right over the right. That film and
// JAM.PT at Gennetines (https://www.youtube.com/watch?v=Lu4T4oup7eA) agree.
// Floor distances and the size of each turn toward a neighbour are illustrative.
const ring = 62;
const degrees = 180 / Math.PI;
const quarter = Math.PI / 2;
const polar = (r: number, a: number): Position => ({ x: r * Math.cos(a), y: r * Math.sin(a) });
/** How far a dancer turns from facing the centre to face a neighbour. */
const toNeighbour = 54;
/** Dancers also step a little toward whoever they face, in radians round the ring. */
const approach = 0.17;
/** The ring goes round twice between the claps and the crossings. */
const ringTurns = 2;

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const between = (a: Position, b: Position, u: number): Position => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) });
// Nobody holds hands. Each dancer's two arms are drawn as arm lines ending at
// a hand: the right hand's place beside the body, right +x and forward -y.
/** Arms up and out to the sides, like wings. */
const wings = { x: 26, y: -8 };
/** Arms down, close to the body, for the crossings. */
const lowered = { x: 17, y: 4 };
/** Both hands in front of the chest, a little apart, between claps. */
const clapping = { x: 7, y: -26 };
/** A short pulse just after a count: a finger snap or a hop. */
const pulse = (sinceCount: number, length = 0.45) =>
  sinceCount < 0 || sinceCount > length ? 0 : Math.sin(Math.PI * sinceCount / length) ** 2;

export function repasseadoFrame(time: number): LiveFrame {
  const count = Math.max(0, Math.min(64, time * 4));
  const weight = countedSupport(count, [0, 1], 2, 0.22, 1);
  // Trad Mad Dublin: hands arrive on the beat. Begin the first clap
  // during the last gathering step so contact spans the loop boundary.
  const distanceToClap = Math.min(count, Math.abs(count - 1), Math.abs(count - 2), 64 - count);
  const clap = pulse(0.225 + distanceToClap);
  const dancers: Dancer[] = [];
  for (let identity = 0; identity < 4; identity++) {
    const follower = identity % 2 === 1;
    // Leader, partner on the leader's right, other leader, other follower.
    const home = quarter - identity * quarter;
    // Toward the partner is to a leader's right and to a follower's left.
    const partnerSide = follower ? -1 : 1;
    let around = home, radius = ring, facing = 0, spin = 0, hop = 0;
    // Raise the arms, gather the hands or flick outward for a snap.
    let up = 0, gather = 0, snap = 0;
    if (count < 32) {
      const bar = Math.floor(count / 4), beat = count - bar * 4;
      // The ring travels anticlockwise once the claps are done.
      around = home - ringTurns * 2 * Math.PI * stepTravel(count - 4, 28, 1, 0.3, 0);
      if (bar === 0) {
        // Three claps toward the centre, then open out to the partner.
        // Everyone has already gathered on the last count of the crossings.
        gather = 1 - blend(count - 3);
        up = 1;
        facing = partnerSide * toNeighbour * blend(count - 3);
      } else {
        // Greet on the first count of each bar, partner and the other
        // neighbour in turn; hold it, then turn to the next one.
        const side = bar % 2 ? partnerSide : -partnerSide;
        facing = side * toNeighbour * (1 - 2 * blend((beat - 1.6) / 2.4));
        hop = pulse(beat, 0.7);
        up = 1; snap = pulse(beat);
      }
    } else {
      // Four crossings: change places with the other neighbour on three
      // steps, then four counts stepping on the spot, arms up, to the partner.
      const local = count - 32, block = Math.min(3, Math.floor(local / 8)), within = local - block * 8;
      const u = stepTravel(within, 3, 1, 0.3, 0);
      const away = block % 2 === 0;
      // Leaders travel one place clockwise and back; followers the reverse.
      const direction = follower ? -1 : 1;
      const progress = away ? u : 1 - u;
      around = home + direction * quarter * progress;
      // Leaders pass through the middle first, then the followers do.
      const inside = follower !== away;
      // The two who change places pass close by each other.
      radius = ring * (1 + (inside ? -0.4 : 0.2) * Math.sin(Math.PI * u));
      // Arriving, the partner is on the other side from where they were.
      const settled = -partnerSide * toNeighbour, original = partnerSide * toNeighbour;
      const from = block === 0 ? -original : away ? original : settled;
      facing = lerp(from, away ? settled : original, u);
      // Growing `around` is travel to the dancer's own left; positive spin turns right.
      spin = (away ? -direction : direction) * 360 * u;
      // Face the centre again in time for the next claps.
      if (block === 3) facing *= 1 - blend((within - 6.5) / 1.5);
      // Arms drop for the crossing and come up again for the partner.
      up = Math.max(blend((within - 2.6) / 1.2), 1 - blend(within / 0.8));
      // On the last count everyone closes in, hands ready for the claps.
      gather = block === 3 ? blend(within - 7) : 0;
      radius -= 16 * gather;
      if (within >= 4) { hop = 0.6 * pulse(within % 1, 0.7); if (within < 7.5) snap = pulse(within % 1); }
    }
    if (count < 4) radius -= 16 * gather;
    // Turning right looks along the ring anticlockwise, and the other way.
    around -= approach * facing / toNeighbour;
    // One arm: `side` is -1 for the left. The wings rock with the steps, one
    // hand forward as the other goes back, and flick up and out on a snap.
    const arm = (side: number): Position => {
      const rock = side * weight * 3.5 * (1 - gather);
      const wing = { x: wings.x + 3 * snap, y: wings.y - 3 * snap + rock };
      const hand = between(between(lowered, wing, up), { x: clapping.x * (1 - 0.85 * clap), y: clapping.y }, gather);
      return { x: side * hand.x, y: hand.y };
    };
    const pose = polar(radius, around);
    dancers.push({
      ...pose, angle: around * degrees - 90 + facing + spin, weight, sink: -2 * hop,
      arms: { left: arm(-1), right: arm(1) },
      slot: identity, id: String.fromCharCode(65 + identity), role: follower ? 'follower' : 'leader',
    });
  }
  return { dancers, hands: [], weight: 0, section: count < 32 ? 0 : 1 };
}

const crossingPhrases = ['Leaders through the middle', 'On the spot, to your partner', 'Followers through the middle', 'On the spot, to your partner'];
export const repasseadoDance: Dance = inSets({
  id: 'repasseado', category: 'set', title: 'Repasseado', origin: 'Miranda do Douro, Trás-os-Montes, Portugal',
  description: 'Two couples clap, turn as a ring with raised arms greeting each neighbour, then change places by crossing.',
  group: setGroup(235, 235), duration: 16, millisecondsPerPhrase: 1600, roles: true,
  sections: [
    { name: 'Ring', start: 0, duration: 8, detail: 'Three claps, then the ring turns anticlockwise: greet your partner, then your other neighbour, bar by bar.' },
    { name: 'Crossings', start: 8, duration: 8, detail: 'Change places with your other neighbour, then step on the spot facing your partner. Four times.' },
  ],
  phrases: ['Clap, clap, clap', 'Greet partner', 'Greet neighbour', 'Greet partner', 'Greet neighbour', 'Greet partner', 'Greet neighbour', 'Greet partner',
    ...crossingPhrases, ...crossingPhrases],
  guides: `<circle class="guide" r="${ring}"/>`,
  viewBox: '-170 -150 340 300',
  note: '64 counts · Four counts per bar · Arms up, fingers snapping.',
  sources: '<a href="https://ballifolk.altervista.org/repasseado.html" target="_blank" rel="noreferrer">Steps: Balli Folk</a> · <a href="https://www.youtube.com/watch?v=mlELdda0XNE" target="_blank" rel="noreferrer">Film: Trad Mad Dublin</a> · Counts and the two turns of the ring follow the film. Nobody holds hands: the two arm lines of each dancer are their own arms, hands meeting in front for each clap, out to the sides when raised, flicking out on each finger snap and close to the body while crossing. Arm height, the hop on each greeting and the lifted leg of the step on the spot cannot be shown from above. While crossing, everyone turns once over the shoulder that leads: left when moving left, right when moving right.',
  frame: repasseadoFrame,
});
