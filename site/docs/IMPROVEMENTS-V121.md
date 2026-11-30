# Campus simulations v121

Baseline: live Site v120, source commit `fdc061a614a45a168ee095768bb6719c5deb3c2f`. This update is manually published to the same Site and preserves its audience. No automatic deployment is configured.

## Changes

- Simulation inspection: one-finger Orbit or Pan, two-finger centroid pan plus pinch, clean finger handover, camera-only zoom and Campus/Classroom/Assembly views. Drag/hold/cancel gestures preserve the orbit pivot. Photos controls and undo remain intact.
- See model minimizes the sheet to a visible Show controls button without pausing, restarting, or discarding results. Duplicate tools are hidden. Visible building labels pass inspection gestures through to the canvas; enabling Tools restores label interaction.
- Lighting: explicit building target, immediate Open doors / Close doors and courtyard/rear shortcuts using the actual room doors. Block B's reversed physical orientation is respected. The entrance gate is excluded. Room door changes persist like the existing global door control; lighting share links retain their existing behavior and do not capture door openness.
- Current-school evacuation and Living School use the actual existing campus. The unbuilt extension no longer renders or blocks routes; existing trees remain obstacles. Expanded scenarios retain the proposed walls and planned tree handling. Closing restores the prior view, layers and doors.
- Evacuation comparison results appear as three compact rows. Quickest/delta labels require matching completed runs; incomplete or untested choices are explicit. Details use the same recorded results.
- Airflow occupancy, Class / Empty / Sport and custom generation changes start a continuous segment at the current time. CO₂, elapsed time, history, chart horizon and play/pause state persist. Room, initial conditions, manual ACH and calibration remain explicit reset paths.
- Rainwater accepts separate daily demand for RT01/RT02/RT03 and a seven-day rainfall sequence. Forecasts show storage, shortfall and remaining dry-day supply, independently of the animated storm. Shared views sanitize and restore the new fields. Legacy campus-total demand is split equally until per-tank values are edited.

## Assumptions

Evacuation timings and ventilation remain illustrative, not validated engineering predictions. Rainwater forecasts use configured initial levels, no transfer between tanks, and capture-before-use daily order; excess above capacity is lost before daily demand. Remaining days assume no further rain and unchanged demand. Weather, catchments, demand, and tank data are scenario inputs.

## Validation

Passing checks cover actual current/expanded scene obstacles and restoration; three matching full-campus evacuation runs and compact results; live activity/occupancy mass balance and playback; per-tank/per-day water conservation and actual input handlers; all 40 controlled room doors, target isolation and actual light aperture gating; share-link roundtrips and private-field exclusion; model-data byte identity; and the portable export's 41 scripts, 9 stylesheets and original imagery.

Navigation checks execute the actual pointer handlers, including one/two-finger gestures, handover and click/hold rules. Existing Photos movement, speed, ten angles, Ctrl+Z and overlay regressions pass, along with 20 simulation handoffs and 20 handoffs with Photos open.

Browser review at a narrow 681×468 CSS viewport verified compact controls, See model / Show controls, camera drag during active airflow, continuous Sport changes, lighting target and immediate door controls, and a drag starting directly over a visible building label. The review caught and fixed a CSS specificity problem that hid the return button. The browser's preview-only live CSS reload error was cleared by reloading the finalized source; it is injected by the preview server and not part of the deployed files.

Physical Android/iOS touch feel and exact portrait rendering were not verified. The added browser hit-test fixture is retained for a browser-capable runtime; it was not claimed as passed in this environment. No new measured ventilation calibration or building survey is implied.

## Source and rollback

Maintained JavaScript/CSS sources are copied into v121 assets with `tools/prepare-v121-assets.cjs`. The prior v120 release assets remain unchanged. Guarded index transforms and focused tests are under `tools/`; feature notes are in the corresponding v121 documents. Saved v120 remains the rollback point.
