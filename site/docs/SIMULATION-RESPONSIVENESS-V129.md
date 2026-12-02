# Simulation responsiveness and results

Source baseline: `aa5554f625655c310dd448161398fdeb719fb1c8` (published version 128). This pass preserves the TD outdoor classroom concept, campus geometry, original photographs, financing information and physical movement rules.

## Changes

- Evacuation route setup uses cancellable scheduled slices, with an 8 ms target budget and at most eight generator advances per task. Navigation-grid and route-field loops yield more frequently. This is cooperative scheduling, not a hard real-time guarantee: a single operation can exceed its target on a slow device.
- The panel and minimized playback button show Preparing while routes are built. Camera controls remain available. Settings changes replace the pending setup; closing, switching simulations or hiding the tab cancels it. A hidden-tab cancellation or preparation error explains how to retry with Reset.
- Replay prepares the same population, then starts automatically. It preserves the inspection camera and completed comparison results. Same-scope changes retain the camera even during pending setup.
- Compact results distinguish the time all selected classrooms are cleared, including their teachers, from the time everyone, including support areas, reaches assembly. Unfinished milestones show an em dash. Saved results retain classroom clearance separately.
- Living School distinguishes Play, Pause, Resume and Replay. Completed gatherings and lessons stop; campus break and lunch remain continuous. Frame catch-up is limited to twelve 0.05-second steps and a 10 ms target budget, retaining fixed-step collision checks. Rendering retains the existing CPU/GPU cadence.

## Verification

- Cooperative setup unit checks: deferred execution, task/time limits, cancellation, completion and recoverable failure.
- Real-scene controller check: settings changes during setup, stale callback rejection, close cancellation, camera preservation, 15-person completion, milestone values, exact-start replay and retained results.
- Milestone checks: teachers and support groups, incomplete/unplaced occupants, fixed recorded times and no mutation of movement state.
- Living controller checks: all playback labels, exact replay population/settings, bounded catch-up, hidden-tab pause and door-change guard.
- Minimized-control checks: Preparing, Resume and Replay mirror the source controls, preparation disables both buttons, and each click forwards once.
- General integration: 20 simulation handoffs and 20 Photos handoffs, focus/navigation restoration, original geometry preservation and physics consistency.
- Version 128 TD geometry, session and PNG export regressions pass; its files remain unchanged.
- All 50 executable script blocks parse; the index differs only in three release asset references. Canonical and release copies match. Movement and population code is unchanged.
- Portable export preserves 46 scripts, 11 stylesheets, 255 original images, 162 online display images and 85 saved views; exported assets and their order pass verification.

The older Living School movement test passes its four real-CAD activity movement checks, then encounters a stale settings expectation that omits the pre-existing `scenario: 'custom'` field. That unrelated fixture was not changed. Browser/pixel and physical-phone validation were unavailable in this pass following the preview access block; DOM/controller tests are not a claim of device performance.

Publication uses the explicit Sites save/deploy flow. Automatic deployment is not enabled.
