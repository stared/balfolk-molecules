# Congo de Captieux

Implemented as a fixed set of two couples, with a 64-beat cycle comprising sixteen four-beat rondeau steps. A/B and C/D remain partners. A/C take the leader route; B/D take the follower route.

## References and visual inspection

- [Olivier Pécheux's notation, February 2016](https://www.dansetrad.fr/fiches/fiches_pdf/Congo_de_Captieux.pdf): rhythm on page 1, formation and sequence on page 4, role-specific detail on pages 5–10. The diagrams were rendered and inspected alongside the text.
- [Frisse Folk demonstration at Kattendijk](https://www.youtube.com/watch?v=M0vr8fQoyCQ): frames sampled throughout the 40-second demonstration, with closer inspection of its ending. Useful for the interaction, underarm passage and assisted reunion. Its description credits Didier Oliver & Emmanuel Pariselle Duo for the music.
- [Gennetines 2004 workshop demonstration, uploaded by Michael Shade](https://www.youtube.com/watch?v=ZHovppdfZBk): inspected successive frames through a complete cycle and the following repeat.
- [Pierre Corbefin and Philippe Marsac workshop, Brussels 2011, uploaded by Elenette](https://www.youtube.com/watch?v=iSI2-4J3NOM): supplementary frame inspection. Other participants sometimes obscure the foreground set.

These were visual frame inspections, not motion capture or an independent dance-teacher review.

## Choreographic decisions

| Beats | Figure |
|---|---|
| 1–16 | Approach, retreat, approach; exchange under an arm, leader inside. |
| 17–32 | Counterpartner meeting, outward turn, tiroir with leader behind, left turn. |
| 33–48 | Followers cross left shoulders diagonally; leaders cross right shoulders behind them. Sideways chase, then left turns. |
| 49–64 | Return by different routes. Leaders play in the centre while followers go behind them; original partners reunite. |

The basic supports are left on beat 1, right on 3, left on 3½, right on 4. The final support anticipates the next direction. Turns use explicit winding rather than shortest-angle interpolation. Followers begin turning during the tiroir and prepare each diagonal before travelling. Head direction can differ from body direction during counterpartner play.

The finale shows floor travel and connection, omitting the vertical lift and precise grip. Body-centre distances, curves and timing within each step are illustrative. The follower's last two figures include gestures and footwork that the basic support indication does not fully describe. This implementation uses the sixteen-step version; it does not combine the shorter collected variant with this cycle.

## Integration and checks

The two routes are mirrored by a half turn for the other couple. A fixed camera includes the complete cycle without following or zooming during movement. Roles remain visible; adding/removing pairs is available only for variable formations.

The sequence retains four figure groups and sixteen movements. Hover, keyboard focus or touch reveals the detailed movement. There is no horizontal sequence scrolling at the tested widths.

Automated checks cover identity, bounds, minimum body separation throughout the cycle, continuous positions/body/head angles, cycle closure, passing shoulders, anticipatory retreat, partner holds and turn direction. Browser checks cover 1440×900, 768×1024, 390×844, 320×568 and 844×390, including playback, seeking, tooltips and switching between Congo and a twelve-couple circle. Screenshots were reviewed and used to tighten the camera bounds and clarify the underarm curve.

## Movement and timing

The [four-recording review](../research/motion/congo-dynamics.md) and [count sheet](../research/motion/congo-counts.csv) describe the previous animation at 3d506d5. The rebuilt score uses one-based counts. The two routes pass through separate floor marks with tangents derived from adjacent marks. Turn intervals specify direction and total winding independently of those marks. Each beat has a rebound, including beat two of the long left support.

| Counts | Choice in the rebuilt score |
| --- | --- |
| 41–44 | The leader releases the look before pivoting. The follower tracks across the turn. At 42 the eye directions move left at about 157°/s and 86°/s respectively at 120 BPM. |
| 44–49 | The leader turns 450° from 44 to 47½. The follower turns 315° from 45 to 47.9 and moves into the return diagonal on 48. Frisse Folk and the written version informed the long turn. The shorter exit visible at Boombal remains an alternative outside this score. |
| 57–61 | The leaders lean towards their right sides and look inward. The followers pass outside them and arrive facing their original partners. |
| 61–65 | The partners reconnect and compress together before opening into the next advance. The floor view leaves out the assisted lift. |

Home spacing is 72 units for a nominal body diameter of 28. Sampling every 0.001 beat at 120 BPM gives a peak travel speed of 4.21 diameters per second during the outside loop and a peak body rotation of 326°/s during the long turn. These are model measurements. The films establish the sequence and relative timing more reliably than absolute speed.

## Music

Three recordings are available: Bargainatt's *Pris entre Captieux*, Trencadit's *Congò de M. Lagardère*, and Duo Brotto Lopez's *Congo de Captieux* at Eurre in 2012. Each has a measured timing map and a selected passage containing complete 64-count dance cycles. See [music synchronization](music-sync.md#congo-de-captieux) for exact sources, phrase-origin evidence, timing bounds and playback checks. No music retains the adjustable practice tempo, initially 120 BPM.
