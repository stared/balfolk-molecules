// Runs after `vite build`: writes dist/<dance>/index.html and its preview.png
// for every dance, and the front page's preview.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dances } from '../src/dances/catalog.ts';
import { dancePage } from './pages.ts';
import { previewMoments, previewPng, previewSvg } from './social-preview.ts';

const dist = new URL('../dist/', import.meta.url);
const frontPage = readFileSync(new URL('index.html', dist), 'utf8');
const moment = (id: string): number => {
  const time = previewMoments[id];
  if (time === undefined) throw new Error(`No preview moment for "${id}" in scripts/social-preview.ts`);
  return time;
};
for (const dance of dances) {
  const directory = new URL(`${dance.id}/`, dist);
  mkdirSync(directory, { recursive: true });
  writeFileSync(new URL('index.html', directory), dancePage(frontPage, dance));
  writeFileSync(new URL('preview.png', directory), previewPng(previewSvg(dance, moment(dance.id), 'dance')));
}
// The front page shows the site's name over the Cercle circassien swing.
const front = dances.find(dance => dance.id === 'cercle');
if (!front) throw new Error('The front-page preview needs the Cercle circassien');
writeFileSync(new URL('social-preview.png', dist), previewPng(previewSvg(front, moment(front.id), 'site')));
console.log(`Wrote ${dances.length} dance pages and ${dances.length + 1} previews`);
