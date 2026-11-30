# Evacuation order and teachers · version 123

Baseline source: version 122, `4535c0bb3e8b6ac1c03187226c5ba8d8adb73dec`.

The both-door planner retains full indoor/outdoor travel cost and increases its illustrative queue allowance from 0.32 to 0.48 per assigned pupil. This gives a few more near-tie pupils a rear-door route at reset, rather than making them change exits after queuing. Teachers are not counted as an initial pupil queue. No fixed 50/50 allocation or optimal-route claim is made.

Each classroom reserves a separate color group in the assembly area. At the first outdoor transition, each pupil takes an unoccupied place in the deepest available row, closest to the center of the field; subsequent exits fill the outer rows. Columns within a row favor a short lateral walk. Assignment is based on actual exit order, not person ID, and remains fixed afterwards. Pupils face their teacher when assembled. Space remains available for passing; destinations avoid modeled walls, trees, furniture and planted islands. Support-area pupils use remaining clear places, with capacity and route load counted separately from reserved class groups.

There is still exactly one teacher per classroom. The teacher stays at the initial position while any pupil from that classroom remains inside, then follows to a dedicated position in front of the class and faces the group. Intentional teacher supervision does not inflate doorway-queue statistics. This is an illustrative behavior assumption, not an evacuation protocol. Teacher figures are 1.72 m tall versus 1.12 m pupils and slightly wider. Their turning/stride silhouette remains within existing obstacle and person clearance; living-school figures are unchanged.

## Verification

- `test_evacuation_order_v123.cjs`: actual campus geometry with 48/100 pupils per classroom, three proposed or all nine rooms, and the current-school reference (156 total people). Checks one teacher per classroom, last teacher crossing, assembly rank, class frontage/facing, unique destinations, wall/table clearance and person spacing through completion. Maximum test has 948 people including support groups and nine teachers; this is a stress test, not enrollment.
- `test_evacuation_teachers_visual_v123.cjs`: adult height, visual body clearance, assembled orientation, preserved seated/living-school behavior.
- `test_evacuation_occupied.cjs`: updated the former outer-first assertion to the requested center-first exit ordering. Additional courtyard-only all-room/48 and rear-only proposal/100 runs complete without blocked occupants or sustained outdoor stalls.
- Existing open-ground crowd, automatic comparison, comparison metrics and compact-results tests remain applicable. Exact-start comparisons preserve their populations and visible state.
- Active release uses `hope-evacuation-v123.js`; the maintained source remains `hope-evacuation.js`. `prepare-v123-assets.cjs` synchronizes them. `patch_evacuation_teachers_v123.cjs` provides the guarded renderer change.

Model results remain illustrative: the queue allowance, walking speed, reaction behavior, furniture access and real exits are not measured drill data. Center-first class groups and teacher supervision can affect total assembly time differently from classroom clearance; no universal speed improvement is promised.
