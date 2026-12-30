# When Noirmoutier changes direction

Krystyna Krupiszewska, who teaches at Numinosum, reported that the change of direction came too late, pointing to [Maxime Chevrier's film](https://www.youtube.com/watch?v=7KMtjBA5XZI). She was right, by about a count and a half.

## Measurement

A pose detector (YOLO11m-pose) tracked three dancers over 31 cycles: Sabine Murzeau in [her film](https://www.youtube.com/watch?v=irwosIDSCoM), and Christian Pacher and Julien Wieser in [theirs](https://www.youtube.com/watch?v=13UD8GVFcMg). They walk toward the camera, so ankle height on screen shows how far forward they are. Count 0 is the landing of the first step forward, read from the frames. Cycles were compared one by one, not averaged into a path.

| Event | Films | Before | Now |
| --- | --- | ---: | ---: |
| Furthest forward | 2–2.5 in most cycles, then a short hang | 4 | 2.6 |
| Left foot lands behind | about 3.5 | 4 | 3.5 |
| Halfway back | mostly 4–5 | 6 | 4.15 |
| Back in place | about 5 to 5.5 | 8 | 5.5 |
| Turn, side-on | about 4 | 4.5 | 4.0 |
| Turn, back to the front | 4.5–5 | 5 to 7 | 4.7 |
| Turn, facing front again | about 6–6.5 | 8 | 6.5 |

Chevrier's feet at practice tempo give the same order: the last step forward lands just after 2, the free foot lifts, and it lands behind at about 3.6.

## Cause

The step notes put the first step back on count 4 (their "temps 5"). The animation took that as the moment the body starts back and stretched the forward travel to fill the gap. The notes also say that on the count before, the free foot only closes up without landing, so nothing carries the body forward there. Tests then required forward travel until 4, which protected the mistake.

## Back, then in place

Krystyna's second remark: 1 2 3 go forward, 4 5 (or 4 5 6) back, and 6 7 8 (or 7 8) stay in place. The first correction had moved the start of the way back but still spread it over all the remaining counts, so the rows never stood still. A test even required that drift.

The same recordings show the stop. Median change of depth per cycle, as a share of the whole path, with counts from zero:

| Counts | Murzeau | Wieser | Pacher |
| --- | ---: | ---: | ---: |
| 3.5 to 5 | −0.57 | −0.64 | −0.52 |
| 5 to 6 | 0.00 | 0.02 | −0.08 |
| 6 to 7 | −0.21 | −0.20 | −0.05 |

The small step from 6 to 7 is undone before the next advance and includes the lifted foot, so it is not drawn. The animation now goes back in one stride and stays in place from 5.5 until the next advance.

## Limits

Ankle height includes the lifted foot, so single values are approximate. Distances are schematic. An attempt to align the films with the mapped recordings by melody was inconclusive, so this does not test where count 0 falls in the music. Row motion at Retz showed the two rows four counts apart, but camera movement hid the exact split between forward and back.
