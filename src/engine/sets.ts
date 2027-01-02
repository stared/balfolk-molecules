import { itemAt } from '../utils/indexed.ts';
import { label } from '../utils/label.ts';
import type { Dance, GroupSize, LiveFrame } from '../model.ts';

const usualBox = '-210 -200 420 400';
/** Column and row of each set. A set stays where it is as others come and go. */
const cells = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [2, 1]] as const;

/** Any number of sets for a fixed number of people, with this much floor for each. */
export const setGroup = (width: number, depth: number): GroupSize => ({ unit: 'set', usual: 1, min: 1, max: cells.length, floor: { x: width, y: depth } });

/** Sets side by side on the same music: one frame for each of them. */
export function besideEachOther(states: readonly LiveFrame[], { group, viewBox }: Pick<Dance, 'group' | 'viewBox'>): LiveFrame {
  const first = itemAt(states, 0), floor = group?.floor;
  if (states.length === 1 || !floor) return first;
  const taken = cells.slice(0, states.length), centres = taken.map(([column, row]) => ({ x: column * floor.x, y: row * floor.y }));
  const [, , width, height] = (viewBox ?? usualBox).split(' ').map(Number) as [number, number, number, number];
  const across = 1 + Math.max(...taken.map(([column]) => column)), deep = 1 + Math.max(...taken.map(([, row]) => row));
  const before = (set: number) => set * first.dancers.length;
  return {
    ...first, centres, middle: { x: (across - 1) / 2 * floor.x, y: (deep - 1) / 2 * floor.y },
    view: Math.max(1, across * floor.x / width, deep * floor.y / height),
    dancers: states.flatMap((state, set) => state.dancers.map(d => ({
      ...d, id: label(before(set) + d.id.charCodeAt(0) - 65), x: d.x + itemAt(centres, set).x, y: d.y + itemAt(centres, set).y,
    }))),
    hands: states.flatMap((state, set) => state.hands.map(hand => ({ ...hand, dancers: [before(set) + hand.dancers[0], before(set) + hand.dancers[1]] as [number, number] }))),
  };
}

/** Give a dance for one set as many sets as asked for. */
export function inSets(dance: Dance): Dance {
  const many = (frame: Dance['frame']): Dance['frame'] => (time, cycle, count = 1) => besideEachOther(Array.from({ length: count }, () => frame(time, cycle)), dance);
  const { vary } = dance;
  return { ...dance, frame: many(dance.frame), ...vary && { vary: chosen => {
    const version = vary(chosen);
    return { ...version, ...version.frame && { frame: many(version.frame) } };
  } } };
}
