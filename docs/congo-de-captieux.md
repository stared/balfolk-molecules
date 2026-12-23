# Congo de Captieux

Implemented as a fixed set of two couples, with a 64-beat cycle comprising sixteen four-beat rondeau steps. A/B and C/D remain partners. A/C take the leader route; B/D take the follower route.

## What to watch

Two independent choices appear in Settings. The default combines a travelling turn after the palm touch with an outside reunion. The controls change the choreography at the current count without moving the music clock.

**Step back after palm touch** removes one revolution for each dancer. In [Folk et Traditions at 2:00](https://www.youtube.com/watch?v=WQQmzGxkWho&t=120s) the navy shirt and white collar step apart facing each other before turning towards their own partners. Compare the red trousers at [Gennetines at 0:10](https://www.youtube.com/watch?v=ZHovppdfZBk&t=10s), the red shirt at [Boombal at 2:04](https://www.youtube.com/watch?v=v0TO89A5B3s&t=124s) and the blue skirt at [Frisse Folk at 0:14](https://www.youtube.com/watch?v=M0vr8fQoyCQ&t=14s). The travelling turn carries the dancers away from the contact. No extra step is inserted.

**Followers loop inside at reunion** follows [Olivier Pécheux’s notation](https://www.dansetrad.fr/fiches/fiches_pdf/Congo_de_Captieux.pdf), second part, steps 7 and 8. The follower goes behind the leader and finishes on the centre side. Compare [Folk et Traditions at 1:48](https://www.youtube.com/watch?v=WQQmzGxkWho&t=108s), where the colourful top comes past navy. In the default finish the leaders turn back towards partners still outside the set. Watch purple and green in [Frisse Folk at 0:36](https://www.youtube.com/watch?v=M0vr8fQoyCQ&t=36s) and white and purple at [Boombal at 2:23](https://www.youtube.com/watch?v=v0TO89A5B3s&t=143s). The default uses the outside meeting and a compact paired turn. The wind-up and size of the lift vary even between the two couples in Frisse Folk.

The controls represent independent route choices. The four combinations have not each been established as a distinct traditional version.

## Choreographic decisions

| Beats | Figure |
|---|---|
| 1–16 | Approach, retreat and approach again. Exchange under the arm with the leader inside. |
| 17–32 | Meet the counterpartner, separate and exchange places with the original partner. The leader passes behind the follower. |
| 33–48 | Followers pass left shoulders diagonally. Leaders pass right shoulders behind them. Travel beside the counterpartner and turn left. |
| 49–64 | Return on separate routes. Leaders play in the centre and original partners meet again. |

Supports fall on 1, 3, 3½ and 4, starting on the left. The body springs through count 2 while the foot stays planted. The default shows the assisted jump through a change in apparent size and a shadow under the follower. The inside finish uses a grounded wheel. The diagram simplifies grip and foot placement during both finishes.

## Integration and checks

The two routes are mirrored by a half turn for the other couple. A fixed camera includes the complete cycle without following or zooming during movement. Roles remain visible; adding/removing pairs is available only for variable formations.

The sequence retains four figure groups and sixteen movements. Hover, keyboard focus or touch reveals the detailed movement. There is no horizontal sequence scrolling at the tested widths.

Automated checks cover identity, bounds, minimum body separation throughout the cycle, continuous positions/body/head angles, cycle closure, passing shoulders, anticipatory retreat, partner holds and turn direction. Browser checks cover 1440×900, 768×1024, 390×844, 320×568 and 844×390, including playback, seeking, tooltips and switching between Congo and a twelve-couple circle. Screenshots were reviewed and used to tighten the camera bounds and clarify the underarm curve.

## Movement and timing

The [four-recording review](../research/motion/congo-dynamics.md) and [count sheet](../research/motion/congo-counts.csv) describe the previous animation at 3d506d5. The rebuilt score uses one-based counts. The two routes pass through separate floor marks with tangents derived from adjacent marks. Turn intervals specify direction and total winding independently of those marks. Each beat has a rebound, including beat two of the long left support.

| Counts | Choice in the rebuilt score |
| --- | --- |
| 17–20 | The approach slows into the palm touch. Both dancers keep looking towards the other through contact. |
| 21–28 | The leader travels through the exit. Partners exchange sides and look across the set again before starting the next turn. |
| 41–44 | The leader releases the look before pivoting. The follower tracks across the turn. |
| 44–49 | The leader starts turning just before 44 and completes 450° by 47¼. The follower turns 315° from 45 to 47.9 and travels diagonally through 48. The shorter corner turn seen at Boombal is a different variation from the palm exit and is outside this score. |
| 57–61 | Leaders approach right sides together, lean in and release. Their next heading depends on where the followers arrive. |
| 61–65 | The partners take a two-hand hold, compress together and open into the next advance. One hand stays connected. Count 65 is the next count 1. |

## Second review against the recordings

These comparisons use the [count sheet](../research/motion/congo-counts.csv) for video times. Its app columns refer to the older implementation. The checkpoint below is 1486ec6.

| Event | Checkpoint | Revised default |
| --- | --- | --- |
| 19½, angular difference between eye direction and the other dancer | About 71° each | About 6° and 2° |
| 27½, counterpartner spacing | 3.5 body diameters | 2.1 diameters |
| 61 to 62, original partner spacing | 38 to 37.7 floor units | 66 to 39 floor units |
| Closest approach of partners during the reunion | Near 60½, while still turning towards each other | Near 63.6, during the hold |
| Peak travel at 120 BPM | 4.21 body diameters per second | 2.59 diameters per second, or 3.68 with the inside loop |

For the palm comparison, take the shortest angle between each dancer’s body angle plus gaze offset and the line to the other dancer. For spacing use centre distance with a diameter of 28. Peak rates use 0.001-beat intervals. These are measurements of the model.

For a separate visual check, Apple Vision neck positions in Frisse Folk at 640 × 360 gave horizontal coordinates of 392 and 564 pixels at 37.53 s, then 433 and 535 pixels at 38.08 s. The projected gap closes by about 41% over that beat. In the model the separation along the approach axis falls from 66 to 39 units. The path was tuned using this footage. Perspective, missed detections and timing uncertainty limit the comparison. The same check at Boombal puts white and purple closer together by 145.27 s than at 144.81 s. The floor view does not reconstruct camera depth.

The full-cycle image motion check used the 90th percentile of camera-corrected flow magnitude in rows 28–119 at the resolution in the [review](../research/motion/congo-dynamics.md). In Frisse Folk and Gennetines there is more movement during count 44 than during 43, before the next diagonal. That informed the earlier start of the corner turn. The crowded Folk et Traditions view does not resolve that timing. Motion elsewhere on the floor contributes to the signal.

## Lift and release

Compare the green sleeves at [Frisse Folk, 38–40 s](https://www.youtube.com/watch?v=M0vr8fQoyCQ&t=38s) with the purple shirt at [Boombal, 115–117 s](https://www.youtube.com/watch?v=v0TO89A5B3s&t=115s) and [145–147 s](https://www.youtube.com/watch?v=v0TO89A5B3s&t=145s). The follower rises while the pair is still close. Only after the rise do the dancers open up. The earlier animation had already released the second hand and was opening the pair by that point.

The default compresses on 63, shows the follower rising around 63.4, and peaks near 64.1. The second hand stays connected through the peak and releases as the follower descends. The landing carries through the next downbeat. These are animation timings chosen from the sequence visible in the clips. The grid uncertainty precludes assigning the same takeoff count to every dancer. The amount of lift is illustrative.

## Music

Three recordings are available: Bargainatt's *Pris entre Captieux*, Trencadit's *Congò de M. Lagardère*, and Duo Brotto Lopez's *Congo de Captieux* at Eurre in 2012. Each has a measured timing map and a selected passage containing complete 64-count dance cycles. See [music synchronization](music-sync.md#congo-de-captieux) for exact sources, phrase-origin evidence, timing bounds and playback checks. No music retains the adjustable practice tempo, initially 120 BPM.
