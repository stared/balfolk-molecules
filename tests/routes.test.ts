import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { danceIdAt, dancePath } from '../src/engine/routes.ts';
import { addOptions, optionsIn, withOptions } from '../src/engine/options.ts';
import { dances } from '../src/dances/catalog.ts';
import { pageTitle } from '../src/dances/about.ts';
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
    assert.ok(head.includes(`<title>${pageTitle(dance)}</title>`));
    assert.ok(!head.includes('social-preview.png'), 'No front-page image left behind');
    assert.ok(!head.includes('Explore the steps of'), 'No front-page description left behind');
    const description = /<meta name="description" content="([^"]*)"/.exec(head)![1]!;
    for (const word of [dance.title, ...dance.aliases ?? [], ...dance.versions ?? [], 'moves', 'visualization', 'phases', 'choreography']) assert.ok(description.includes(word), `${dance.id}: ${word} can be searched for`);
    const body = (html: string) => html.slice(html.indexOf('</head>')).replace(/(<(h1|p) id="dance-(?:title|names)">)[^<]*/g, '$1');
    assert.ok(page.includes(`<h1 id="dance-title">${dance.title}</h1>`));
    for (const name of [...dance.aliases ?? [], ...dance.versions ?? []]) assert.ok(page.slice(page.indexOf('</head>')).includes(name), `${dance.id}: ${name} is on the page`);
    assert.equal(body(page), body(frontPage), 'The app itself is unchanged');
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

test('a part that goes another way is named in the address, and read back from it', () => {
  for (const dance of dances) {
    const options = dance.options ?? [];
    assert.equal(new Set(options.map(({ key }) => key)).size, options.length, `${dance.id}: one address word for each part`);
    for (const { key, usual, ways } of options) {
      assert.ok(!['dance', 'dancers', 'pairs', 'lines', 'sets'].includes(key), `${key} means something else`);
      assert.ok(ways.length === 1 || usual, `${dance.id}: with several ways to pick from, the usual one needs a name`);
    }
    // Every combination of every way.
    const all = options.reduce<[string, string][][]>((sets, { key, ways }) => sets.flatMap(set => [set, ...ways.map(({ value }): [string, string][] => [...set, [key, value]])]), [[]]);
    const url = (chosen: Map<string, string>) => { const address = new URL('https://example.org/'); addOptions(address, dance, chosen); return address; };
    const seen = new Set<string>();
    for (const chosen of all.map(set => new Map(set))) {
      assert.deepEqual([...optionsIn(dance, url(chosen).search)], [...chosen]);
      const version = withOptions(dance, chosen);
      assert.equal(version.duration, dance.duration);
      // No switch may be dead, and no two combinations may look the same.
      const look = JSON.stringify(Array.from({ length: version.duration * 16 }, (_, i) => version.frame(i / 16, 0, dance.group?.usual ?? 5)), (_, value) => typeof value === 'number' ? Math.round(value * 1e3) / 1e3 : value);
      assert.ok(!seen.has(look), `${dance.id}: ${[...chosen]} changes nothing`);
      seen.add(look);
    }
  }
});
