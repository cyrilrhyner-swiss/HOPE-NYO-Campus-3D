# Evacuation door matching · version 124

Version 123 chooses a modest front/rear allocation using travel distance and an illustrative queue allowance. Its seat-by-seat assignment could give a rear-door place to a pupil whose starting position made that route more costly than another pupil's.

The new step retains exactly the same front/rear pupil counts and every starting position, then matches the two available doors to the pupils with the lowest additional walking cost for that allocation. Teachers and pupils who can reach only one door are excluded. Equal-cost assignments keep their original door, and the tie-break remains deterministic. Single-door choices bypass matching entirely. This is a local improvement for a fixed door allocation, not a claim of a globally optimal evacuation strategy.

The larger teacher still exits last and joins the reserved place in front of their class. Assembly places remain assigned by actual exit order from the center-facing rows toward the outer rows. Collision clearance, avoidance, movement speed and all population settings remain unchanged.

Verification:

- `test_evacuation_door_assignment_v124.cjs` checks fixed door counts, unchanged people/start records, teacher and unreachable-door exclusions, deterministic ties, and least additional route cost against exhaustive small examples.
- `test_evacuation_door_assignment_scene_v124.cjs` compares actual geometry and exact starting positions against the shipped v123 core for 48 and 100 pupils in each proposed classroom.
- `test_evacuation_order_v123.cjs` checks all five classroom/campus/current-school scenarios through complete assembly with teacher-last order, spacing and obstacle clearance.
- Existing single-door movement and comparison tests remain applicable. The change yields cooperatively during route construction.

Matched proposed-classroom runs (same people, exact starts and door counts):

| Pupils per classroom | Pupil clearance, v123 | Pupil clearance, v124 | Last at assembly, v123 | Last at assembly, v124 |
| --- | ---: | ---: | ---: | ---: |
| 48 | 30.10 s | 27.15 s | 71.45 s | 71.45 s |
| 100 | 38.30 s | 36.70 s | 76.50 s | 71.45 s |

Results are model times under the existing assumptions; they are not observed school drill times or an egress assessment.
