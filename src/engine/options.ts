import type { Chosen, Dance } from '../model.ts';

// Parts of a dance that people do in more than one way. Each part switches on
// its own, in the settings and in the address, such as `?partner=front`.

/** The ways that an address asks for. */
export const optionsIn = ({ options = [] }: Dance, search: string): Map<string, string> => {
  const asked = new URLSearchParams(search);
  return new Map(options.flatMap(({ key, ways }): [string, string][] => ways.filter(({ value }) => asked.get(key) === value).map(({ value }) => [key, value])));
};

/** Say in the address what differs from the usual way. */
export const addOptions = (url: URL, { options = [] }: Dance, chosen: Chosen): void => {
  for (const { key } of options) if (chosen.has(key)) url.searchParams.set(key, chosen.get(key)!);
};

/** The dance as danced the chosen ways. */
export const withOptions = (dance: Dance, chosen: Chosen): Dance =>
  dance.vary && chosen.size ? { ...dance, ...dance.vary(chosen) } : dance;
