# Bal limousine

A mixer in three-time for any number of couples, 64 bars long. One count in the app is one bar: three footfalls, left-right-left, then right-left-right.

| Counts | Figure |
| --- | --- |
| 1–32 | Hands joined, facing in, the ring goes to the left. One three-step travels, the next closes almost on the spot. |
| 33–64 | Eight times four bars. Leaders dance two three-steps in and two out. Followers wait for two, then turn left across in front of their leader to his left, where the next leader is. |

Followers meet eight leaders in a cycle. With five couples a leader ends the cycle three partners further on.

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
| Ring travel in two counts | 0.75 m | 1.08 m | 0.6 m with five couples, 0.8 m from seven |
| Leaders inmost, from the ring | count 1.2, 0.17 m in | count 1.0, 0.39 m in | count 1.05, 0.27 m in |
| Leaders outmost | count 3.2, 0.63 m out | count 3.0, 0.65 m out | count 3.05, 0.63 m out |
| Follower waiting | not tracked | 0.37 m out | up to 0.41 m out |
| Follower inmost | not tracked | count 2.5, 0.44 m in | count 2.6, 0.37 m in |
| Follower’s turn | not tracked | counts 1.5 to about 4 | counts 1.4 to 4.3 |
| Rise and fall of the shoulders | about 3 cm, twice a count | about 3 cm, twice a count | same rhythm, as a slight change of size |

What follows from it:

- The ring swells on the first beat of odd counts and coasts through the next bar. It does not stop.
- Leaders sway in one wave of four counts and go well outside the ring. The follower passes just as they are furthest out, so she needs only a shallow dip.
- The follower’s turn starts before she travels and is still unwinding when she arrives.

The leader curves are medians of 8 passes (Etournias) and 20 (Numinosum); the follower curves of 9 passes, all from Numinosum, because the Etournias followers were hidden too often. Scale is approximate. The animation uses 60 units to a metre.

The animation was then measured the same way, from the screen: 60 screenshots a second of the running app, dancers located by colour, the same diagrams. This showed two faults that sampling the code had missed. The rocking of the body on each footfall broke up the glide of the ring, so it is a third of the usual size here. The followers were fastest a bar too late; their path is now one smooth curve fitted to both the position and the speed of the filmed followers.

## Choices

- Leaders keep facing the centre. In both films they also turn their shoulders by varying amounts, some left and some right; no common pattern emerged. The written notes have them turn half left on the way in with the right arm raised. One leader does so in two of the Etournias figures, and some do in Duo Thébaut’s ball film.
- No hand contact is drawn during the crossings. One Etournias leader guides the follower past by the hand; the lesson does not mention it.
- The arm swing is a bend in the arm lines, forward once a bar, alternately larger and smaller.
- The ring turns 330° in 32 bars. Up to seven couples its size grows with the number of dancers, keeping neighbours about an arm’s length apart.

Not checked: a dancer has not reviewed the animation. The arm swing is schematic.
