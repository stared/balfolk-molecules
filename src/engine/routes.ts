/** Each dance has its own page, `<base><id>/`, so a shared link carries that
 * dance's title and preview image. `base` ends with a slash. */
export const dancePath = (base: string, id: string): string => `${base}${id}/`;

/** The dance a location names: its path, or the `?dance=<id>` links used
 * before dances had pages of their own. Undefined for the site's front page. */
export function danceIdAt(base: string, pathname: string, search: string, ids: readonly string[]): string | undefined {
  const segment = pathname.startsWith(base) ? pathname.slice(base.length).split('/')[0] : undefined;
  if (segment !== undefined && ids.includes(segment)) return segment;
  const legacy = new URLSearchParams(search).get('dance');
  return legacy !== null && ids.includes(legacy) ? legacy : undefined;
}
