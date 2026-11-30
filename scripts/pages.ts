// A page of its own for every dance. Link previews are read by crawlers that
// do not run scripts, so each dance's title, description and image must be in
// static HTML at that dance's address.
import type { Dance } from '../src/model.ts';
import { dancePath } from '../src/engine/routes.ts';

export const siteUrl = 'https://p.migdal.pl/balfolk-molecules/';
export const danceUrl = (dance: Dance): string => new URL(dancePath('', dance.id), siteUrl).href;
export const previewUrl = (dance: Dance): string => `${danceUrl(dance)}preview.png`;
const attribute = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The front page's HTML with its head rewritten to describe one dance. */
export function dancePage(html: string, dance: Dance): string {
  const title = `Balfolk Molecules: ${dance.title}`;
  const description = `${dance.description} An interactive, top-down animation of the steps, in time with music.`;
  // Each replacement must find exactly one tag, so a reworded head cannot
  // silently leave a dance page describing the front page.
  const replace = (pattern: RegExp, replacement: string) => {
    if ((html.match(new RegExp(pattern, 'g')) ?? []).length !== 1) throw new Error(`Expected exactly one match of ${pattern}`);
    html = html.replace(pattern, () => replacement);
  };
  const content = (selector: string, value: string) =>
    replace(new RegExp(`(<meta ${selector} content=")[^"]*(")`), `<meta ${selector} content="${attribute(value)}"`);
  replace(/<title>[^<]*<\/title>/, `<title>${attribute(title)}</title>`);
  replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${danceUrl(dance)}">`);
  content('name="description"', description);
  content('property="og:url"', danceUrl(dance));
  content('property="og:title"', title);
  content('property="og:description"', description);
  content('property="og:image"', previewUrl(dance));
  content('property="og:image:alt"', `${dance.title}: dancers seen from above, each trailing their path, over the structure of the dance.`);
  return html;
}
