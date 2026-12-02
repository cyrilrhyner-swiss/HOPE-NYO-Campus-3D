# Campus simulations v124

Baseline: published Site version 123, source commit `efba88db88868579b744b8770179fdab2bab5b86`.

This revision improves the existing simulations and photo workspace. The campus model, original photographs and baseline construction dimensions remain intact. Publishing is an explicit Site version operation; no automatic deployment is configured.

## User-visible changes

- Airflow: subtle permanent window and door vent paths, connected same-side opening paths, more room-volume flow, continuous playback up to 20 simulated minutes per second. Arrow motion has a separate readable visual clock.
- Living School: exact final fence axes and gate gaps, blocked vegetable beds, no ordinary garden shortcuts, at most four pupils and one supervising teacher visiting the garden during break. Lesson, break and lunch scenarios show their purpose and indoor/grounds/garden occupancy. Door changes pause movement until Restart rebuilds routes.
- Rain: gentle cancellable new-block camera focus, framing that excludes the open control panel on desktop and phone, and flow pulses following the final visible pipe centerlines and elbows at Block B and RT-02. The duplicate former-kitchen schematic is removed.
- Lighting: real toilet vent/transom glow, working support-room door controls, daylight and lights-off on exit, and a session-only Keep settings when leaving checkbox. Existing kitchen/food-store opening paths are preserved.
- Sun: actual geometry casts shadows in the Canvas2D renderer and Low power WebGL. Software preview is deliberately lower resolution.
- Photos: Equal side-by-side gives the original photo and 3D canvas identical pixel dimensions and aspect ratio. Desktop controls use a narrow sidebar; portrait phone controls use a compact lower panel. Photo folders, movement, lens angles and review controls expand on demand. Camera pose, notes, original photo selection and existing keyboard/undo behavior are preserved.
- Evacuation: keeps the proven door quotas while assigning the pupils with the lowest actual route penalty to each door. Teacher-last exits, center-first assembly and original starting places remain intact.

## Validation

Feature reports contain the exact regression commands and results:

- `AIRFLOW-VISUALS-V124.md`
- `living-school-v124.md`
- `RAIN-FLOW-V124.md`
- `LIGHTING-V124.md`
- `SUN-SHADOW-V124.md`
- `EVACUATION-DOOR-MATCHING-V124.md`

Integrated checks passed: original model data byte identity and script order; photo movement and undo; 54 equal-frame desktop/phone geometries; desktop/phone rain framing; portable export with 43 scripts, 10 stylesheets, 255 original photos and 162 display images; 40 simulation/photo handoffs plus focus/navigation restoration.

The full model VM setup exceeded the old 30-second harness limit while multiple suites were running. A temporary 120-second initialization allowance was used for final photo/export/integration regressions without relaxing behavior assertions.

Browser review covered equal photo/model dimensions, collapsible controls, closed-window and connected-opening flow, faster playback, support-room doors and night lighting, day restoration, real software sun shadows and solar playback, and rain framing. Phone frame geometry is covered by deterministic layout tests; this environment blocks browser device-emulation tools, so these checks are not a substitute for testing on a physical phone.

These remain illustrative campus planning simulations. CO2, rain storage and illumination depend on assumptions; movement results are model comparisons rather than evacuation certification or measured predictions.
