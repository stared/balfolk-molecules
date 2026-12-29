# Dance motion review

[58 selections with viewing notes](references.md) · [40 player recordings and matching footage](recordings.md) · [First survey by setting](initial-survey.md) · [Additional Polish references](polish-dances.md) · [Searches](queries.csv) · [Frame inspection log](inspection.csv)

This review compares version `3ae646b` with individual performances. Counts start at zero and cycles at one. Time conversions use the [local beat timestamps](../../src/engine/music-time.ts) for each recording. A variable beat clock can follow changes in tempo while a gesture still lands late. The comparisons below sample pose functions directly. Browser playback latency remains outside the measurement.

## Madison

[Watch the side-by-side video](madison.mp4) or [open the interactive preview](preview.html). The silent video plays two continuous cycles at Gennetines speed, the return at half speed and counts 13–19 at quarter speed, including the first three steps on the new wall. Both panels keep the 270° left turn and its wind-up. Only the lateral return changes. The preview uses the app's poses with a separate SVG renderer. In the player, Madison defaults to a quarter turn right. Select **Settings → Big turn (270° left)** to use the turn studied here.

The candidate spreads the return over counts 3–7. Halfway moves from 5.50 to 5.00 and travel from 3.5 to 4.5 increases from 12% to 27%. The two observations below informed this choice. They are from one recording and cannot independently validate it. The short right turn belongs to a different variant. Its completion time cannot establish whether the selected 270° left turn is late.

**Keep the wall sequence. Revisit the lateral pause first.** [Gennetines](https://www.youtube.com/watch?v=Kmh3_-Z_vkU&t=7s) shows a crowded floor. In two front-facing examples the torso starts returning while the [model](../../src/dances/madison.ts) holds its centre still from count 3 to 4. Both reach the first extreme around 3. Try carrying the centre back during the free-leg swing, keeping the foot support sequence.

| Measure | Blue shirt, cycle 1 | Red dress, [cycle 9](https://www.youtube.com/watch?v=Kmh3_-Z_vkU&t=67s) | Model |
| --- | ---: | ---: | ---: |
| Return covered from 3.5 to 4.5 | 31% | 34% | 12% |
| Half return in counts | 5.06 | 4.95 | 5.50 |
| Half return without camera correction | 4.90 | 5.17 | 5.50 |
| Model delay at half return | 208 ms | 258 ms | Reference |

Manual torso centres sampled every half count at 320 × 180 were corrected by subtracting horizontal tent-post motion. Lucas–Kanade tracking at 640 × 360 started at (498, 78) in frame 214 and (72, 8) in frame 2036, window 23 × 23, pyramid levels 0–2. One point leaves rotation, lean and perspective unresolved. Half return interpolates between samples relative to the observed return extent. The script's position traces use outbound extent instead. The extra decimals show the calculation precision.

### Wall change

[Utrecht](https://www.youtube.com/watch?v=ZphsCqujYWQ) teaches a quarter turn right. The animation winds 60° right and turns 330° left. Both reach the same wall. Use performances with the long left turn to evaluate its dynamics. Timing alone cannot account for this difference.

At Gennetines the new torso direction appears stable earlier in all eight selected turns. Some dancers recur. Film brackets use visual shoulder and torso estimates every eighth count at 30 fps. The model enters and stays within 22.5° of its final heading at 15.84. This measures facing, with no inference about foot loading.

| Cycle | Clothing | Frames | Model delay |
| --- | --- | --- | --- |
| [1](https://www.youtube.com/watch?v=Kmh3_-Z_vkU&t=13s) | red | 424–430 | 0.33–0.53 s |
| 1 | black top and patterned skirt | 424–431 | 0.29–0.53 s |
| [2](https://www.youtube.com/watch?v=Kmh3_-Z_vkU&t=21s) | floral | 654–660 | 0.21–0.41 s |
| 2 | blue | 656–663 | 0.11–0.35 s |
| [8](https://www.youtube.com/watch?v=Kmh3_-Z_vkU&t=66s) | white | 2025–2032 | 0.06–0.29 s |
| [9](https://www.youtube.com/watch?v=Kmh3_-Z_vkU&t=74s) | floral | 2251–2258 | 0.10–0.33 s |
| [10](https://www.youtube.com/watch?v=Kmh3_-Z_vkU&t=81s) | floral | 2475–2480 | 0.23–0.39 s |
| 10 | blue | 2477–2484 | 0.09–0.33 s |

[Bal Digital at 90 s](https://www.youtube.com/watch?v=u14Rk787qdA&t=90s) and [224 s](https://www.youtube.com/watch?v=u14Rk787qdA&t=224s) show a short turn and forward foot extension near the floor in frames 3056–3061 and 6749–6752. The last interval drops from 640 to 320 ms across cycles 7 and 23. The model's average speed over the 330° unwind doubles from 516 to 1,031°/s. Neither shot establishes that tempo alone determines the dancer's choice.

## Repasseado

**Review the speed of the ring separately from the claps.** [Trad Mad Dublin](https://www.youtube.com/watch?v=mlELdda0XNE&t=54s) shows four dancers with a fixed camera at 25 fps. Add 10.946 s to film time for [Omiri](https://www.youtube.com/watch?v=QFTd2lbAD7o). Onset-envelope correlation over the first 170 s at 2 ms spacing differs by 4 ms from the [previous estimate](../../docs/music-sync.md#repasseado).

### Ring travel

Track the white suit and waistcoat on opposite sides. Mark when their torso centres swap horizontal order with the waistcoat nearer the camera, then the next swap with that same dancer nearer. This estimates one circuit without requiring identical starting angles. The [model](../../src/dances/repasseado.ts) places white at A on the near side and waistcoat at C at the start. In cycle 3 the four successive order reversals fall around counts 7.4, 14.4, 20.5 and 26.9. The model crosses at 11.0, 18.2 and 25.2 and falls short of a fourth reversal before 32. Camera angle affects that comparison. The same-direction interval is more informative.

| Film cycle | First window | Next same-direction window | Elapsed counts | Model |
| --- | --- | --- | ---: | ---: |
| [3](https://www.youtube.com/watch?v=mlELdda0XNE&t=56s) | 1425–1431 | 1551–1557 | 12.40–13.64 | 14.24 |
| [5](https://www.youtube.com/watch?v=mlELdda0XNE&t=106s) | 2662–2668 | 2781–2787 | 11.68–12.92 | 14.24 |

The ranges combine the earliest and latest frame choices. They exclude additional uncertainty from lean, perspective and departures from opposite positions. The model spreads two circuits over counts 4–32 with small deviations toward neighbours. Both sampled circuits are quicker. Check where the quartet uses the remaining time before changing the overall rotation rate. These windows do not measure the whole 32-count section.

### Claps

First palm contact for the dancer in black on the left compared with minimum hand separation in plan view. Positive values mean the model is later than the window midpoint.

| Cycle | Contact frames | Previous delays |
| --- | --- | --- |
| [3](https://www.youtube.com/watch?v=mlELdda0XNE&t=54s) | 1356–1357, 1365–1366, 1375–1376 | 66, 93, 80 ms |
| [5](https://www.youtube.com/watch?v=mlELdda0XNE&t=103s) | 2594–2596, 2603–2605, 2613–2615 | 77, 104, 92 ms |
| [6](https://www.youtube.com/watch?v=mlELdda0XNE&t=128s) | 3213–3214, 3222–3223, 3232–3233 | 113, 140, 127 ms |

The previous median delay was 93 ms, or 0.24 counts. The revised animation centres each clap on its pulse, including the first at the loop boundary. The recording map, steps, hops and ring travel are unchanged. Mean absolute error against the nine contact midpoints above fell from 99 to 20 ms.

Two additional sequences from the same film yielded a mean absolute error of 119 ms before and 34 ms after. The dancer on the left changes in the last sequence. These are additional observations from one performance. The windows span 40–80 ms and the video's own audiovisual offset is unknown.

| Cycle | Clothing | Contact frames | Signed errors after change |
| --- | --- | --- | --- |
| [4](https://www.youtube.com/watch?v=mlELdda0XNE&t=78s) | Black top | 1975–1976, 1984–1986, 1993–1995 | −6, 1, 29 ms |
| [7](https://www.youtube.com/watch?v=mlELdda0XNE&t=152s) | Waistcoat | 3832–3833, 3841–3842, 3851–3852 | 42, 69, 56 ms |

## Congo de Captieux

**The Eurre group appears to start its figure 16 counts later than the app.** The earlier reading treated a raised arm as an extra arch during the return. Watching the surrounding figures suggests this is the usual first arch. In the [interactive preview](preview.html), select Congo to compare both alignments using the same recording clock.

| Independent recording | Underarm exchange | Return without the same arch |
| --- | --- | --- |
| Folk pour tous, pink shirt | [5–7 s](https://www.youtube.com/watch?v=MhUf1avxEvs&t=5s) | [11–14 s](https://www.youtube.com/watch?v=MhUf1avxEvs&t=11s) |
| Folk et Traditions, mustard trousers | [84–86 s](https://www.youtube.com/watch?v=WQQmzGxkWho&t=84s) | [91–94 s](https://www.youtube.com/watch?v=WQQmzGxkWho&t=91s) |
| Boombal, red shirt and floral dress | [92–94 s](https://www.youtube.com/watch?v=v0TO89A5B3s&t=92s) | [99–102 s](https://www.youtube.com/watch?v=v0TO89A5B3s&t=99s) |

These are viewing windows from sampled sequences. They support the order of the figures. Only Eurre can establish how that group phased the dance against this particular recording.

In Eurre, look for a close reunion [around 82 s](https://www.youtube.com/watch?v=FqqQUn081W0&t=80s), approach and retreat, [arch around 89 s](https://www.youtube.com/watch?v=FqqQUn081W0&t=88s), then [free exchange and turn around 96–98 s](https://www.youtube.com/watch?v=FqqQUn081W0&t=95s). The next [reunion and arch](https://www.youtube.com/watch?v=FqqQUn081W0&t=111s) repeat within the same recording. The alignment hypothesis places the arches at local counts 12.53–13.16 and 12.98–13.60, both within the existing full arch. The following table uses the original clock.

| Eurre, 30 fps | Frames with raised arms | Local counts | Model arch height |
| --- | --- | --- | ---: |
| Cycle 3 | 2682–2691 | 28.53–29.16 | 0 |
| Cycle 4 | 3604–3613 | 28.98–29.60 | 0 |

These are visibility windows inside the gesture. They cannot establish exact grip onset, foot phase or which couples keep contact throughout. The 16-count shift is a hypothesis specific to this floor. The [musical phrase analysis](../../docs/music-sync.md#congo-de-captieux) independently supports the current tune origin. Group entry and tune origin can differ. Keep the pulse map intact. Compare the [Frisse Folk ending](https://www.youtube.com/watch?v=M0vr8fQoyCQ) separately for the assisted reunion. The [selected sixteen-step version](../../docs/congo-de-captieux.md) omits lift height and precise grip.

## Other dances

These are qualitative checks of formation and movement against the [video selections](references.md) and [dance implementations](../../src/dances). Sub-beat timing remains unmeasured here.

| Dance | What the footage supports | Limit of the animation or evidence |
| --- | --- | --- |
| Bourrée bancale | [Lombers](https://www.youtube.com/watch?v=0-y1Qst2EwM&t=12s) supports separating trios and individual passes. | The exact release and reconnection curves remain estimates. Trace one outside dancer before applying the twelve-person version. |
| Hanter Dro | [New York](https://www.youtube.com/watch?v=94qL6c0wVUA&t=62s) shows neighbours sharing travel with different vertical amplitudes. | The uniform chain misses that variation. The Klamm dip belongs to its own example. Barray's pulse choice still needs independent validation. Rejected by a teacher in December 2026, see [the correction](teaching-review.md#correction-after-a-teachers-review). |
| An Dro | [Brittany](https://www.youtube.com/watch?v=YTqUY-ghtwY&t=23s) supports connected arm motion. | All model neighbours curl together at fixed spacing. The floor shows changing gaps. |
| Drumul Dracului | [Begodanzas](https://www.youtube.com/watch?v=nZiFSGN6dAg&t=36s) supports continuous links. [Close-up](https://www.youtube.com/watch?v=nZiFSGN6dAg&t=87s) isolates closing feet. | Arizona's open ends cannot validate tension across the ring. Stamp strength and timing remain open. |
| Chapelloise | [Aleman's Marsj](https://www.youtube.com/watch?v=kGau6uKu64w&t=60s) supports an arch and partner exchange. | The model releases before reaching for the next partner. The precise gap needs a continuous hand track. |
| Cercle circassien | [Tent floor](https://www.youtube.com/watch?v=u5SEdAAg1NQ) supports ring, pair swing and promenade. | Crowding affects when partners meet. Swing revolutions and travel are illustrative. |
| Branle de Noirmoutier | [Paris](https://www.youtube.com/watch?v=Ui6s1Xsz7bc&t=52s) supports two lines releasing and passing. | The [one-row demo](https://www.youtube.com/watch?v=eQNkqVfkG4o&t=35s) shows kicks but cannot validate the four-count offset. Rejected by a teacher in December 2026, see [the correction](teaching-review.md#correction-after-a-teachers-review). |
| Waltz | [Paris](https://www.youtube.com/watch?v=dSv4orCCgnQ&t=17s) supports couples turning in close quarters. | Fixed spacing and a half turn per bar relative to the travel path simplify navigation. Support dots cannot show interleaving feet. |
| Scottish | [Lombers](https://www.youtube.com/watch?v=9SIJ3O4C3Nc&t=23s) shows the couple centre travelling during rotation. | A single full pivot is one pattern. [Improvisation](https://www.youtube.com/watch?v=OH6zYLhuHHg&t=30s) also changes hold and direction. |
| Mazurka | [Pierre and Minga](https://www.youtube.com/watch?v=vTj6wwWyEro&t=76s) support the close-embrace choice. | The fixed 29-unit spacing cannot show [Bristol's opening and return](https://www.youtube.com/watch?v=OxppIwnUPZo&t=22s). |
| Tzadik Katamar | [Gadi Bitton](https://www.youtube.com/watch?v=rsYtGF61dy0&t=79s) supports changing facing while continuing around the circle. | The current turn travels on both supports. [In-place and three-step variants](../../docs/dance-review.md) need separate comparisons. |

## Reproduce

Run `node research/motion/compare.mjs` with Node 24 or later. To regenerate contact sheets with FFmpeg, append a media directory and a fresh output directory. Supply full videos from frame zero named `Kmh3_-Z_vkU.webm`, `u14Rk787qdA.webm`, `FqqQUn081W0.mp4` (30 fps) and `mlELdda0XNE.mp4` (25 fps). Madison turn sheets begin two counts before the boundary. Dublin clap sheets contain 30 consecutive frames. Video windows are manual observations. Recheck them if the source edits or beat timestamps change. Media stays outside the repository.


To regenerate the standalone preview and silent video from the repository root, run `node research/motion/build-preview.mjs` and `node research/motion/render.mjs research/motion/madison.mp4`. The latter overwrites the video.
