import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { danceIdAt, dancePath } from '../src/engine/routes.ts';
import { dances } from '../src/dances/catalog.ts';
import { dancePage, danceUrl } from '../scripts/pages.ts';
import { previewMoments, previewSvg } from '../scripts/social-preview.ts';

const ids = dances.map(dance => dance.id);

test('a dance is addressed by its own path, under any base', () => {
  for (const base of ['/', '/balfolk-molecules/']) for (const id of ids) {
    assert.equal(danceIdAt(base, dancePath(base, id), '', ids), id);
    assert.equal(danceIdAt(base, `${base}${id}/index.html`, '', ids), id);
    assert.equal(danceIdAt(base, `${base}${id}`, '', ids), id);
  }
});

test('the front page and unknown paths name no dance', () => {
  assert.equal(danceIdAt('/', '/', '', ids), undefined);
  assert.equal(danceIdAt('/balfolk-molecules/', '/balfolk-molecules/', '?pairs=7', ids), undefined);
  assert.equal(danceIdAt('/', '/polka/', '', ids), undefined);
  // The site's own folder must not be mistaken for a dance outside its base.
  assert.equal(danceIdAt('/balfolk-molecules/', '/waltz/', '', ids), undefined);
});

test('links from before dances had pages still open their dance', () => {
  assert.equal(danceIdAt('/balfolk-molecules/', '/balfolk-molecules/', '?dance=cercle&pairs=7', ids), 'cercle');
  assert.equal(danceIdAt('/', '/', '?dance=polka', ids), undefined);
  assert.equal(danceIdAt('/', '/waltz/', '?dance=cercle', ids), 'waltz', 'The path wins over the old parameter');
});

test('every dance page describes that dance and no other', () => {
  const frontPage = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const dance of dances) {
    const page = dancePage(frontPage, dance);
    const head = page.slice(0, page.indexOf('</head>'));
    assert.ok(head.includes(`<link rel="canonical" href="${danceUrl(dance)}">`));
    assert.ok(head.includes(`<meta property="og:url" content="${danceUrl(dance)}">`));
    assert.ok(head.includes(`<meta property="og:image" content="${danceUrl(dance)}preview.png">`));
    assert.ok(head.includes(`<title>Balfolk Molecules: ${dance.title}</title>`));
    assert.ok(!head.includes('social-preview.png'), 'No front-page image left behind');
    assert.ok(!head.includes('Explore the steps of'), 'No front-page description left behind');
    assert.equal(page.slice(page.indexOf('</head>')), frontPage.slice(frontPage.indexOf('</head>')), 'The app itself is unchanged');
  }
  assert.equal(danceUrl(dances.find(dance => dance.id === 'an-dro')!), 'https://p.migdal.pl/balfolk-molecules/an-dro/');
});

test('every dance has a preview moment that draws', () => {
  assert.deepEqual(Object.keys(previewMoments).sort(), [...ids].sort());
  for (const dance of dances) {
    const svg = previewSvg(dance, previewMoments[dance.id]!, 'dance');
    assert.ok(svg.includes('<circle r="14"'), `${dance.id}: dancers are drawn`);
    assert.ok(!/NaN|undefined/.test(svg), `${dance.id}: no broken coordinates or text`);
  }
});
