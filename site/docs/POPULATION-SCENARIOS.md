# Population scenarios

The current-school reference uses approximately 150 children, following the project instruction. It is not an enrollment update or an observed room distribution.

Evacuation retains the custom default of 48 pupils per classroom, a maximum of 100 and playback through 16×. Its population choices now distinguish:

| Scenario | Children | Illustrative classroom teachers | Buildings |
| --- | ---: | ---: | --- |
| Current school | 150 | 6 | Existing Blocks A and B plus support areas |
| Expanded campus | 300 | 9 | Existing and proposed classrooms plus support areas |
| Event | 450 | 9 | Existing and proposed classrooms plus support areas |

The current-school distribution is 19/19/19/18/18/18 children across the six existing classrooms plus 39 in the support groups. Expanded/event allocations are unchanged. One teacher per selected classroom is a model assumption. The existing available-door selector explicitly describes the unavailable opposite door. Completed runs can compare door choices for matching occupants and starting positions. Labels explain that actual clear doorway measurements, furniture/exit access and an observed drill are still needed to interpret these model times.

Living School initially offers the current-school reference of 150 children and six illustrative teachers. Its current graph excludes the proposed classroom floor areas from starts, destinations and traversal, and uses the six existing classrooms. Expanded mode uses 300 children and nine teachers; event mode adds 20 visitors. Custom mode retains the 0–300 children input. These choices do not assert real attendance or teacher numbers. Local-area previews continue to use the selected reduced density, stated explicitly in the scenario note.

Changing Living School pupil/visitor values selects Custom. Shared settings retain the scenario and restore paused; older links without a scenario restore Custom in the expanded model, preserving their earlier meaning. Inputs inconsistent with a named scenario are rejected. No attendance or private records are collected.

Verification: `node tools/test_population_scenarios.cjs` checks actual geometry, current-school exclusion of proposed rooms, child/teacher totals, retained count/speed ranges and settings restoration. Existing evacuation comparison and Living School crowd checks remain applicable. These are CPU/DOM checks, not physical validation or browser screenshots.
