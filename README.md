# Balfolk Molecules

Interactive SVG diagrams of balfolk dances, with continuous playback, a beat timeline,
BPM controls, and adjustable couple counts.

## Credits

**Monika Lipska** contributes dance expertise and collaborative reviews of the
animations. Her feedback shaped Chapelloise's spring and beat alignment, Branle
de Noirmoutier's movement and hand reconnection, and Hanter-dro's pace and
movement timing across recordings.

**Krystyna Krupiszewska**, who teaches at Numinosum, reviewed the animations and
teaching videos. Her feedback corrected the direction dancers spin in Repasseado
and the moment Branle de Noirmoutier changes direction, and replaced videos that
showed the steps wrongly with better ones.

**Patrick Verhaeghe** remarked on Bal limousine that followers do not stand still
while the leaders step in: they dance two bourrée steps, left and right, which
build the momentum for changing places.

## Materials

The dance catalog, movement descriptions, and music selection draw on these general references:

- [Folk dances from France and surrounding countries (Western Europe)](https://balfolktoronto.wordpress.com/wp-content/uploads/2015/03/balfolk-dances.pdf), hosted by Balfolk Toronto: an overview of dance names, formations, regions, difficulty, and video links; used as a repertoire and reference index.
- Wikipedia ([English](https://en.wikipedia.org/), [French](https://fr.wikipedia.org/)): background on dance origins, names, and history, cross-checked with the other references; uncertainties are recorded in the dance review.
- [The Balfolk Database](https://balfolk-db.eu/view/): a community database of tracks, bands, and dance types.
- [Danses trad — Olivier Pécheux](https://www.dansetrad.fr/): dance sheets used for step sequences, counts, and figures.
- [Tutos danse bretonne — Tamm Kreiz](https://www.youtube.com/playlist?list=PLwATTW_EfiwP5Bw3740ZqNSQRyxKBEuAe): a playlist of Breton dance tutorials.
- [AccroFolk](https://www.accrofolk.net/): descriptions of balfolk dances, basic steps, and variants.
- [Folk à Bourk — Apprendre](https://www.folkabourk.fr/apprendre): teaching notes, formation explanations, and group choreographies.
- [Vitrifolk](https://www.vitrifolk.fr/): a collection of dance descriptions, music, and sheet music; we use its written step descriptions for cross-checking.

The animations show selected variants with schematic movement. References for
individual dances and interpretation choices are recorded in the
[dance audit](docs/dance-audit.md) and [dance review](docs/dance-review.md).

Recording choices and animation checks: [shortlist](docs/recording-shortlist.md),
[movement review](docs/movement-review.md), and [audio analysis](research/music-analysis/README.md).

## Learning materials

**Learn this dance** opens a selection of lessons, demonstrations, social dancing and written guides. Choosing a link pauses playback and opens the resource in a new tab.

Before adding a link to [videos.ts](src/dances/videos.ts), try learning a specific movement from it. Check that the steps are right, against a trusted teacher's film, and read the comments. Check the figure against the animation and label variations. A second video should teach something distinct, such as how couples adjust their spacing on a crowded floor. Choose footage independently of the music used for playback.

Give each video a short title and credit the uploading channel. Link to the beginning unless the dance appears partway through a longer programme. Use `stepGuides` for direct links to written instructions. Keep timestamps and selection decisions in the [teaching review](research/motion/teaching-review.md).

## Development

Use Node.js 24.12 or newer and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The development app runs at `http://127.0.0.1:5199/`. Port 5199 is reserved for this project; if it is already occupied, the command reports an error instead of silently choosing another port.

```sh
pnpm test       # choreography, timing, spacing, and transition checks
pnpm typecheck
pnpm build     # typecheck, production bundle, a page and link preview per dance
pnpm preview   # http://localhost:4173/balfolk-molecules/
```

## Layout

- `src/main.ts`: player state, event wiring, and animation loop.
- `src/model.ts`: shared dancer, frame, and dance definitions.
- `src/dances/`: choreography and the dance catalog; `bourree.ts` was formerly `movement.ts`.
- `src/engine/`: rhythm, tempo, participant identity, and formation transitions.
- `src/ui/`: sidebar, SVG rendering, hand paths, DOM helpers, and styles.
- `src/utils/`: small shared utilities.
- `tests/`: Node test runner suites, separate from production source.
- `.github/workflows/deploy.yml`: checks and GitHub Pages deployment.

The app uses TypeScript and SVG without a UI framework. Dance metadata belongs in
`model.ts` and the catalog; a future information panel can be a separate UI module.
No code from the older visualization has been imported as part of this reorganization.

## Deployment

Target: **https://p.migdal.pl/balfolk-molecules/** from `stared/balfolk-molecules`.

In the repository's **Settings → Pages → Build and deployment**, select
**GitHub Actions** as the source (one-time setup). Push to `main` to test, build,
and deploy; the workflow can also be run manually from the Actions tab.
Pull requests run the same tests and production build without deploying.

`vite.config.ts` sets `/balfolk-molecules/` as the production and preview base path,
while development stays at `/`. All generated asset URLs use that project prefix.

### A page per dance

Every dance has its own address, such as `/balfolk-molecules/cercle/`, so a
shared link shows that dance's title and picture. Link previews are read by
crawlers that do not run scripts, so after `vite build` the script
`scripts/build-pages.ts` writes `dist/<dance>/index.html` (the same app with
its own title, description and canonical address) and `dist/<dance>/preview.png`,
plus the front page's `social-preview.png`. Older `?dance=<id>` links still open
their dance.

The pictures are drawn by `scripts/social-preview.ts` and rasterized with
`@resvg/resvg-js` in the bundled Inter font, so they look the same on any
machine. The moment pictured for each dance is set in `previewMoments` there.
To try another one:

```sh
node scripts/social-preview.ts cercle 11 /tmp/cercle.png
```

### Analytics

Usage is measured with [PostHog](https://posthog.com/) only when the build is
given a project key. Set the repository variable `POSTHOG_KEY` under
**Settings → Secrets and variables → Actions → Variables**; `POSTHOG_HOST` is
optional and defaults to the EU cloud. Without the key (local development,
forks) nothing is loaded or sent. In development every event is printed to the
browser console instead.

`src/analytics.ts` records which dance is opened and how (landing, list,
Back/Forward), time spent on each dance, play/pause/restart, seeking by
scrubber or structure, recording and tempo choices, display settings, pair
count, and outgoing links. It stores nothing in the browser, creates
no person profiles, honours Do Not Track and does not record sessions.

The custom domain is inherited from the account's GitHub Pages user site. This
repository intentionally has **no CNAME file** and should not claim `p.migdal.pl`
as its own custom domain: the existing homepage remains at the domain root.
This assumes the account user site is already configured for `p.migdal.pl`.
See [GitHub's custom-domain inheritance documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages#using-a-custom-domain-across-multiple-repositories).

Deployment uses GitHub's Pages artifact and OIDC actions; no custom deployment
secret is needed. The build job has read-only repository access; only the deploy
job has Pages write permission.
