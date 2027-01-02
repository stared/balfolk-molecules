// A page of its own for every dance. Link previews are read by crawlers that
// do not run scripts, so each dance's title, description and image must be in
// static HTML at that dance's address.
import type { Dance } from '../src/model.ts';
import { otherNames, pageDescription, pageTitle } from '../src/dances/about.ts';
import { dancePath } from '../src/engine/routes.ts';

export const siteUrl = 'https://p.migdal.pl/balfolk-molecules/';
export const danceUrl = (dance: Dance): string => new URL(dancePath('', dance.id), siteUrl).href;
export const previewUrl = (dance: Dance): string => `${danceUrl(dance)}preview.png`;
const attribute = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The front page's HTML, describing one dance: in its head, and in the heading and
 * the other names, for search engines that do not run scripts. */
export function dancePage(html: string, dance: Dance): string {
  const title = pageTitle(dance), description = pageDescription(dance);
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
  replace(/<h1 id="dance-title"><\/h1>/, `<h1 id="dance-title">${attribute(dance.title)}</h1>`);
  replace(/<p id="dance-names"><\/p>/, `<p id="dance-names">${attribute(otherNames(dance))}</p>`);
  return html;
}
