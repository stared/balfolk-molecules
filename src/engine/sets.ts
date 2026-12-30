import { itemAt } from '../utils/indexed.ts';
import { label } from '../utils/label.ts';
import type { Dance, GroupSize, LiveFrame, Position } from '../model.ts';

const usualBox = '-210 -200 420 400';
/** Row of each further set. A set never changes rows, so none has to walk through another. */
const rowOf = [0, 0, 1, 1, 0, 1] as const;

/** Any number of sets for a fixed number of people, with this much floor for each. */
export const setGroup = (width: number, depth: number): GroupSize => ({ unit: 'set', usual: 1, min: 1, max: rowOf.length, floor: { x: width, y: depth } });

function centresFor(count: number, floor: Position): Position[] {
  const taken = rowOf.slice(0, count), rows = 1 + Math.max(...taken);
  return taken.map((row, i) => ({
    x: (taken.slice(0, i).filter(other => other === row).length - (taken.filter(other => other === row).length - 1) / 2) * floor.x,
    y: (row - (rows - 1) / 2) * floor.y,
  }));
}

/** Sets side by side on the same music: one frame for each of them. */
export function besideEachOther(states: readonly LiveFrame[], { group, viewBox }: Pick<Dance, 'group' | 'viewBox'>): LiveFrame {
  const first = itemAt(states, 0), floor = group?.floor;
  if (states.length === 1 || !floor) return first;
  const centres = centresFor(states.length, floor);
  const [, , width, height] = (viewBox ?? usualBox).split(' ').map(Number) as [number, number, number, number];
  const extent = (side: 'x' | 'y') => 2 * Math.max(...centres.map(c => Math.abs(c[side]))) + floor[side];
  const before = (set: number) => set * first.dancers.length;
  return {
    ...first, centres, view: Math.max(1, extent('x') / width, extent('y') / height),
    dancers: states.flatMap((state, set) => state.dancers.map(d => ({
      ...d, id: label(before(set) + d.id.charCodeAt(0) - 65), x: d.x + itemAt(centres, set).x, y: d.y + itemAt(centres, set).y,
    }))),
    hands: states.flatMap((state, set) => state.hands.map(hand => ({ ...hand, dancers: [before(set) + hand.dancers[0], before(set) + hand.dancers[1]] as [number, number] }))),
  };
}

/** Give a dance for one set as many sets as asked for. */
export function inSets(dance: Dance): Dance {
  return { ...dance, frame: (time, cycle, count = 1) => besideEachOther(Array.from({ length: count }, () => dance.frame(time, cycle)), dance) };
}
