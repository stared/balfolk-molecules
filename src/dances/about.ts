import type { Dance } from '../model.ts';

/** The dance leads, as in a search; a tab shows only the first words. */
export const pageTitle = (dance: Dance): string => `${dance.title}: dance steps and choreography | Balfolk Molecules`;

const names = ({ aliases = [], versions = [] }: Dance): string =>
  [aliases.join(', '), ...versions.length ? [`variations: ${versions.join(', ')}`] : []].filter(Boolean).join(', and ');

/** The first line of the “Learn this dance” panel: other names, then names of variations that the settings show. */
export const otherNames = (dance: Dance): string => names(dance) && `Also known as: ${names(dance)}`;

/** Names first: search results cut the text after about 155 characters. */
export const pageDescription = (dance: Dance): string =>
  `${dance.title}${names(dance) && ` (also known as ${names(dance)})`}: an interactive visualization of the balfolk dance, its moves, phases and choreography, in time with music. ${dance.description}`;
