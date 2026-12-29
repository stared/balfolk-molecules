# Bal limousine

A mixer in three-time for any number of couples, 64 bars long. One count in the app is one bar: three footfalls, left-right-left, then right-left-right.

| Counts | Figure |
| --- | --- |
| 1–32 | Hands joined, facing in, the ring goes to the left. One three-step travels, the next closes almost on the spot. |
| 33–64 | Eight times four bars. Leaders dance two three-steps in and two out. Followers dance one three-step to the left and one back to the right, turning to face their leader, then two across in front of them to the next place, turning left around the leader. |

Followers meet eight leaders in a cycle. The app starts with eight couples, so everyone meets everyone and ends with their first partner. With five couples a leader ends the cycle three partners further on.

## Sources

- [Rafał Kwietniewski’s lesson](https://www.youtube.com/watch?v=Lp4xyg7d26M), Chata Numinosum, in Polish. He gives the origin as Poitou, one step to the side and one roughly in place, arm swings that finish on the first beat and alternate stronger and weaker, two three-steps in and out for the leaders, and followers passing left in front of them. Read from YouTube’s automatic captions.
- [Les Etournias](https://www.youtube.com/watch?v=4N2DjVPLzzE), November 2012. Three couples, fixed camera.
- [Suzanne Davoust’s notes](https://www.evansvillefolkdancers.com/resources/Notes/B/Bal%20Limousine.pdf), Evansville Folk Dancers. The same 32 bars and eight repeats.

## Movement measured from film

The first version matched where dancers are at a few moments, read by eye. Between those moments it stopped and lunged, which no dancer does. The present one follows paths measured in every frame.

A pose detector (YOLO11m-pose) located the dancers in the Etournias film (2,800 frames) and in 106 s of the Numinosum lesson. Ankles were projected onto the floor with a level pinhole camera: the horizon from the dancers’ heights, the focal length from the roundness of the joined ring. Distances assume shoulders 1.36 m above the ankles. Each film’s own beat map gives the counts, from zero.

| Measure | Les Etournias | Chata Numinosum | Animation |
| --- | --- | --- | --- |
| Ring, slowest against fastest | 0.15 | 0.34 | 0.27 |
| Ring travel in two counts | 0.75 m | 1.08 m | 0.9 m, whatever the size of the ring |
| Leaders inmost, from the ring | count 1.2, 0.17 m in | count 1.0, 0.39 m in | count 1.05, 0.27 m in |
| Leaders outmost | count 3.2, 0.63 m out | count 3.0, 0.65 m out | count 3.05, 0.63 m out |
| Radius of the ring, three couples | 0.92 m | 1.04 m | 0.95 m |
| Follower before crossing, out from the ring | varies | 0.37 m | up to 0.28 m |
| Follower’s move to the right, counts 0.3 to 1.6 | 12 of 14 passes, median 0.21 m | none, median 0.06 m to the left | about 0.2 m |
| Crossing done after three bars | tracks too short | about 90% | about 80% |
| Follower inmost | hidden in most passes | count 2.5, 0.44 m in | count 2.5, 0.45 m in with three couples, less in larger rings |
| Follower’s speed in the crossing | 1.0 to 1.6 m/s | 1.0 to 2.0 m/s | up to 1.5 m/s with three couples, 1.7 with more |
| Follower’s turn | not tracked | back to the camera until 2.25, half round by 3 | see below |
| Rise and fall of the shoulders | about 3 cm, twice a count | about 3 cm, twice a count | same rhythm, as a slight change of size |

What follows from it:

- The ring swells on the first beat of odd counts and coasts through the next bar. It does not stop.
- Leaders sway in one wave of four counts and go well outside the ring. The follower passes just as they are furthest out, so she needs only a shallow dip.
- Followers do not wait. See below.

The leader curves are medians of 8 passes (Etournias) and 20 (Numinosum); the followers’ distance from the centre comes from 9 passes, all from Numinosum, because the Etournias followers were hidden too often to follow through a whole crossing. Scale is approximate. The animation uses 60 units to a metre.

The animation was then measured the same way, from the screen: 60 screenshots a second of the running app, dancers located by colour, the same diagrams. This showed two faults that sampling the code had missed. The rocking of the body on each footfall broke up the glide of the ring, so it was cut to a third. That turned out to be wrong, see below. The followers were fastest a bar too late; their path became one smooth curve, since revised as described below.

## The two steps before the crossing

The first published version had followers wait. Patrick Verhaeghe corrected this: they keep dancing, from left to right in two bourrée steps, and this builds the momentum for changing places. Dancers often forget it on the floor.

Our error had two causes. We took the wait from the one lesson where followers do step in place. The Etournias followers were recorded as “not tracked”, although their tracks do cover these two bars. The written notes already said that followers step left-right-left, right-left-right.

Read pass by pass:

- **Les Etournias**, dancing to Trio Guerbigny’s music: in the tracked passes followers are furthest left within half a bar of the start, furthest right at about count 1.5 to 1.75, and then leave.
- **Chata Numinosum**: followers step in place, some drifting left. In the picture they seem to sway, but on the floor plan they do not.
- **[Folk en Seine’s open-air workshop](https://www.youtube.com/watch?v=tIClmLwb7Rc)**: two followers lunge on to the right foot at the end of the second bar and push off from it.
- **[Rachel Klein’s film](https://www.youtube.com/watch?v=ITEITzIAJKE)**: a small sway, left then right.
- **[Folk Belleville](https://www.youtube.com/watch?v=l01IgVbxuS8)** and **[Folk pour tous](https://www.youtube.com/watch?v=GoNsFqFRvWI)**: most followers step in place.

So the films hold two habits, not one with noise. The animation shows the rocking one. The first step lets the previous crossing run out to the left, the second goes right on to the right foot, and that foot sends the follower left into the turn. The follower is back at the ring within a bar of the pass, settling outwards, as every tracked pass shows.

To make sure the rock is not an error in where the ring’s centre was placed, the centre was fitted again from the joined circle. It moved by less than 0.15 m, and the rock shows from two places in the ring. The same check found the Etournias leaders going in 0.3 m towards their right. All those passes come from one place in the ring and the lesson does not repeat it, so the animation leaves it out.

## Crossing at a dancing pace, facing the partner

A second review by a dancer found three faults: followers ran, they seemed to hover, and their turn had nothing to do with the leader they pass. All three were real.

**Running.** Followers peaked at 2.3 m/s. Two things made the way too long. The ring of three couples had a radius of 1.4 m, where both films have about 1 m. And the dip towards the centre had been copied from those three-couple films to every size of ring. With three couples, places are 120° apart and the straight way between them runs deep inside the ring. With eight they are 45° apart and it hardly does. The crossing is now built from that: the straight way from place to place, bent only as far as needed to pass 0.8 m from the leader. Neighbours stand a metre apart until the floor is full.

**Hovering.** The disc slid evenly while its steps were hardly visible. The body now goes with each three-step, left and then right, rocks on each footfall as in the other dances, and the crossing swells with its two steps. Followers also keep moving as they arrive.

**Turning.** Followers were drawn with a turn laid over their path. In the films the turn belongs to the partner. Chest and head were estimated from shoulders, hips and face in every pass that a search could find near the camera: about 22 passes in [Rachel Klein’s film](https://www.youtube.com/watch?v=ITEITzIAJKE), [Folk Belleville](https://www.youtube.com/watch?v=l01IgVbxuS8), [Folk en Seine](https://www.youtube.com/watch?v=tIClmLwb7Rc) and Les Etournias, after a first look at 12 that included Chata Numinosum. The frames were also looked through by eye.

- About a bar before the pass the chest is already 70 to 90° round to the left, towards the leader. The step to the right is a step back from the leader while facing them.
- They pass face to face, so the follower’s back is to the centre. The chest goes quickly from about 100° to 240° there.
- Arriving on the leader’s left, followers stay turned to them for about another bar, near 250°, and face the centre only as the next figure begins.
- The head stays mostly within 20 to 40° of the leader, from a bar before the pass to a bar after it. A head turning at random would be 90° off.
- Leaders’ heads go from about 50° to the right before the pass to about 55° to the left after it: they follow the follower past.

The angles are rough, since shoulders are often hidden in a pass, and followers differ a good deal: the middle half of them spans 40 to 70° at most moments. In the animation the chest keeps within 50° of the leader and the eyes do the rest.

## Choices

- Leaders keep facing the centre and turn only their heads. In both films they also turn their shoulders by varying amounts, some left and some right; no common pattern emerged. The written notes have them turn half left on the way in with the right arm raised. One leader does so in two of the Etournias figures, and some do in Duo Thébaut’s ball film.
- No hand contact is drawn during the crossings. One Etournias leader guides the follower past by the hand; the lesson does not mention it.
- The arm swing is a bend in the arm lines, forward once a bar, alternately larger and smaller.
- Up to seven couples the ring grows with the number of dancers. A step to the left is equally long in every ring, so a small ring turns further round.

Not checked: no dancer has reviewed the corrected version yet. The arm swing is schematic.
