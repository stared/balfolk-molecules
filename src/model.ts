import type { Phrase } from './engine/phrase-structure.ts';
export interface Position { x: number; y: number }
export interface Dancer extends Position {
  angle: number;
  /** Head direction relative to the body, in degrees. */
  gazeAngle?: number;
  slot: number;
  id: string;
  weight?: number;
  /** Soft lowering of the body, shown as a subtle top-view contraction (0–1). */
  sink?: number;
  /** Height of an assisted jump, normalized from floor to apex. */
  elevation?: number;
  /** Lower-body rotation relative to the facing direction, in degrees. */
  hipAngle?: number;
  /** Torso displacement over the support, in local right/forward SVG axes. */
  bodyLean?: Position;
  stampLeft?: number;
  stampRight?: number;
  role?: 'leader' | 'follower';
  /** Where each hand is when the arms hold nobody (raised, clapping), in the
   * dancer's own axes: right is +x, forward is -y. Drawn as two arm lines. */
  arms?: { left: Position; right: Position };
  front?: 0 | 1;
}
export interface DanceSection { name: string; start: number; duration: number; detail: string }
export interface HandReach { dancers: [number, number]; reach: number; arch?: number; shoulderHold?: number;
  /** How far the second arm reaches into a face-to-face two-hand hold, from 0 to 1. */
  secondHand?: number;
  /** A swing hold, right sides together: each right hand on the partner's
   * right shoulder, each left hand on the partner's waist. */
  swing?: boolean;
  /** A promenade hold, side by side: the first dancer's near hand on the
   * partner's lower back, the partner's near hand on the first dancer's
   * shoulder; the outer arms hang free. 1 is the full hold; toward 0 it
   * opens into the single line of a plain hold. */
  promenade?: number }

export interface LiveFrame { dancers: Dancer[]; hands: HandReach[]; weight: number; section: number;
  /** Radius of the guide circle, where it depends on how many people dance. */
  ring?: number;
  /** How much more floor to show than usual, for a large group. */
  view?: number;
  /** Middle of the floor in view, when the group is not around the origin. People
   * keep their places as others join; the view follows instead. */
  middle?: Position;
  /** Middles of the sets whose floor marks are drawn; one in the middle when omitted. */
  centres?: Position[] }
/** How many people can dance, for dances that are not made of couples. */
export interface GroupSize {
  unit: 'dancer' | 'line' | 'set';
  usual: number; min: number; max: number;
  /** How many join or leave at once; one when omitted. */
  step?: number;
  /** Floor for one set, where sets dance side by side. */
  floor?: Position;
  /** Everyone moves round the middle of the floor, so the whole group may turn. */
  round?: boolean;
}
/** A part of a dance that is done in more ways than one, and can be switched on its own. */
export interface DanceOption {
  /** The part, such as `partner`; also used in the address. */
  key: string;
  /** With one other way, what that is, to tick; with more, the name of the part. */
  label: string;
  /** The usual way, by name, where there are several others to pick from. */
  usual?: string;
  /** What the dance is called when danced any of the other ways. */
  name?: string;
  /** The other ways; `value` stands in the address, as in `?partner=front`. */
  ways: readonly { value: string; label: string }[];
}
/** The way chosen for each part that does not go the usual way. */
export type Chosen = ReadonlyMap<string, string>;
export interface Dance {
  id: string;
  title: string;
  category: 'chain' | 'circle' | 'couple' | 'set' | 'solo';
  /** Other names of this very dance, the most used first; each needs a source (docs/dance-names.md). */
  aliases?: readonly string[];
  /** Names of versions that differ in a part the settings switch. They are not names of the dance itself. */
  versions?: readonly string[];
  origin?: string;
  materials?: readonly { name: string; url: string }[];
  description: string;
  /** Cycle length in timeline phrases, the unit of `frame` time and section starts. */
  duration: number;
  millisecondsPerPhrase: number;
  /** Timeline counts in one phrase; four when omitted. */
  countsPerPhrase?: number;
  /** Musical beats, when timeline counts represent multi-beat steps. */
  beatsPerPhrase?: number;
  /** Foot contacts in counts from the start of a phrase, the same in every phrase. */
  contacts?: readonly number[];
  /** Contacts that differ between phrases; one list per phrase, same units. */
  phraseContacts?: readonly (readonly number[])[];
  /** Shown as the tempo readout's tooltip; a plain practice tempo when omitted. */
  tempoNote?: string;
  /** Coarse parts on the scrubber, in phrases. Each boundary is also a structure boundary. */
  sections: DanceSection[];
  /** One caption per fixed-length timeline phrase; these may cut across movements. */
  phrases: string[];
  /** Movement hierarchy in musical beats; its note is the diagram's tooltip. */
  structure?: { phrase: Phrase; note: string };
  guides: string;
  /** Fixed camera bounds for a compact formation; defaults to the full floor. */
  viewBox?: string;
  note: string;
  /** HTML; only its links are rendered, the prose records limits of the drawing. */
  sources: string;
  roles?: boolean;
  /** One open chain whose dancer order survives a change of dance; not facing lines. */
  formation?: 'chain';
  /** Dances without couples whose size can change; `frame` then takes the count. */
  group?: GroupSize;
  /** Pairs to start with, where the usual five would show the dance less well. */
  pairs?: number;
  /** Leaders each follower moves on by in one cycle, in list order. */
  progression?: number;
  /** Radians the whole ring turns in one cycle; by default half a place back. */
  cycleTurn?: (pairs: number) => number;
  /** Parts that can be danced another way, each on its own. */
  options?: readonly DanceOption[];
  /** What changes in the dance when danced the chosen ways. */
  vary?(chosen: Chosen): Partial<Dance>;
  frame(time: number, cycle: number, count?: number): LiveFrame;
}
