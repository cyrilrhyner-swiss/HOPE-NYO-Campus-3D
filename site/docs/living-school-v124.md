# Living School v124

The simulation is an illustrative planning view for comparing classroom occupancy,
courtyard gathering space and everyday circulation. The four existing activities
remain available; current-school, expansion and event populations retain their
previous meanings. The activity selector, purpose text and live indoor / main
campus / garden counts remain visible in the compact controls.

## Movement changes

- Landscape fence runs now come from the adjusted model CAD data, rather than
  the architecture-only camera collision list. Each run is a swept capsule with
  child-body clearance. The entrance and garden gaps remain usable.
- The modeled raised vegetable bed is excluded from walking and resting places.
- Nobody initially spawns in the fenced garden. Break time reserves garden
  destinations for four pupils and one teacher. Other activities and continuing
  short trips use the main grounds. Indoor quiet groups remain in occupied rooms.
- Altering a door pauses movement before another simulation step. Restart rebuilds
  obstacle paths from the current door geometry. A closed door cannot leave an
  old open-door route running.

`tools/patch_living_v124.cjs` makes guarded, repeatable additions to the inline
scene integration. `dist/assets/hope-living-school.js` remains the canonical module.

## Verification

`node tools/test_living_fences_v124.cjs` initializes the real authored model and
checks adjusted fence coordinates, all fence runs, open garden gap, planted-bed
exclusion, current and expanded populations, zero garden spawn, limited garden
destinations, per-step swept obstacle clearance, body spacing and no teleporting.
It runs current-school break movement for 60 simulated seconds and expanded
movement for 120 seconds, then checks all other activity destinations and door
change/restart behavior. This is a deterministic model test, not a browser render
test or a measured school timetable/capacity study.
