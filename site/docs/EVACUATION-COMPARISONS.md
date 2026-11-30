# Evacuation comparisons and planning populations

The default remains 48 pupils and one teacher per classroom. Each room can now
be adjusted separately from 1 to 100 pupils. Changing the main pupils-per-room
control clears the individual overrides. Two optional presets describe
illustrative occupancy of the expanded campus, not current enrollment:

- School day: 29 pupils in each of nine classrooms, plus 39 support-area
  occupants = 300 children and 9 teachers.
- Event: 46 pupils in the first six classrooms and 45 in the remaining three,
  plus 39 support-area occupants = 450 children and 9 teachers.

The existing toilet, kitchen, storage and forest starts, room seating,
obstacle-aware routing, outdoor passing, independent assembly positions,
body separation and 1–16× playback are retained.

With both doors available, classroom exit assignment estimates the indoor walk
and the outdoor approach to the assembly area, then adds a small illustrative
door queue allowance. This lets front-adjacent seats use the shorter courtyard
route and sends pupils to the rear when its combined route genuinely helps.
Assembly places are offered from the outer rows toward the centre as people
arrive, with the individual targets still checked against planting and walls.

Completed runs are kept in memory for the current page session (up to nine).
Reset, changing the door choice and closing/reopening the panel retain them.
Reload clears them. A repeated run with the same starts and door choice replaces
its previous result. Users can remove a result or clear all results.

Each run measures, at 0.05-second simulation steps:

- the first time at least 95% of all occupants have arrived;
- the last arrival time;
- the highest number waiting inside classrooms simultaneously;
- actual classroom exit crossings, grouped by courtyard/rear doors.

Outdoor yielding is excluded from peak indoor waiting. Support-area occupants
have no classroom exit assignment. A run with blocked, unplaced or remaining
occupants is not saved as completed. Playback speed does not affect the physics.

Comparability is checked against ordered occupant IDs, roles, room IDs, exact
starting positions (rounded to 0.1 mm), and classroom bounds/furniture. Equal
headcounts alone are insufficient. Door choice and playback speed are excluded
from this matching key. Results with different populations/starts/classroom
layout remain visible but are marked as unmatched. Lowest recorded arrival time
is descriptive, not a safety recommendation or proof of an optimal route.

Public sharing API:

```js
hopeEvacuation.getSettings()
hopeEvacuation.applySettings({
  scope: 'all',       // all | proposal | A | B
  count: 48,         // integer 1–100, classroom fallback
  exits: 'both',     // both | rear | courtyard
  extras: true,
  speed: 1,          // 1 | 2 | 4 | 8 | 16
  roomCounts: {}     // optional label -> integer 1–100
})
```

Invalid values are ignored or clamped; applying settings does not start
playback. Calling it while the panel is open rebuilds and pauses the current
run. `getRuns()` returns completed metrics and `matchesCurrent`, omitting the
internal matching key. No personal information or persistence is introduced.

Verification lives in `tools/test_evacuation_comparisons.cjs`, with movement
regressions in the existing occupied, open-space and corner tests. These are
model/DOM checks; they do not certify evacuation safety or browser graphics.
