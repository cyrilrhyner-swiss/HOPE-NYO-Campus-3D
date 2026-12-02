# Simulation interaction improvements v127

Baseline: published version 126, commit `2dbc72b722fc1ce0f562d145f760583da3f9f326`.

## Changes

- Construction playback stops its advance at every phase boundary, with a short viewing hold, so slow frames cannot skip short phases. Optional **Pause at each phase** allows inspection. Completion offers Replay; a paused, partial sequence offers Resume. Actual milestone records remain independent.
- Evacuation retains the current camera when resetting a run or changing pupil counts and available doors within the same building scope. Opening or selecting different buildings still focuses that scope. Finished runs offer a working Replay which keeps settings, starting positions, the chosen view and previously recorded results. Routes, movement physics and teachers are unchanged.
- Minimized phone controls mirror Play, Resume and Replay from the original controller, forwarding a single action.
- Budget labels use actual available screen space beside or above controls, including narrow landscape layouts. Their anchor follows a highlighted room nearer the viewed area, and no rooms selected means no floating price label. Delivery & installation first restores and expands the existing controls, then opens and focuses the details. Price data and scope disclaimers remain unchanged.

## Verification

Focused checks passed for slow construction frames, phase inspection and replay; minimized playback forwarding; a real-scene 27-person evacuation completion and replay with camera/starting-position/result retention; highlighted-room anchors; and 11 price-label layout cases with detail expansion. All 48 active scripts pass syntax checks. Original model data are byte-identical, and evacuation routes and movement code are unchanged from the baseline.

Visual review could not be completed: the managed browser rejected the preview reload through its URL policy. No alternate browser route was attempted. DOM fixtures and geometry checks do not establish pixel correctness, physical-phone performance or certified evacuation timing.

Integration checks passed for 20 ordered simulation transitions and the same 20 transitions from Photos, five focus-return checks and two navigation modes. Portable export preserves 44 scripts, 10 stylesheets, 255 original photos, 162 display images and 85 saved views, including exact asset bytes and load order. The five release assets match the tested source files.

The existing public audience is preserved. Publication is manual; automatic deployment remains disabled.
