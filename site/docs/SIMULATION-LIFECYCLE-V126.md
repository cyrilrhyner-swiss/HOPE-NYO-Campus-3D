# Lighting and solar ownership v126

Baseline: Site version 125, commit `0a27741aad0f9d11ee57c177027d71c6c9f2774e`.

## Corrected behavior

An enabled Sun & Shadow preview previously continued multiplying scene brightness after Lighting opened. After selecting sunset in Sun, Lighting could report Day while the model still looked like dusk, and default Lighting exit could fail to restore full daylight.

Lighting now suspends the solar preview on entry, on an explicit Day/Evening/Night choice, and on exit. Solar date, selected time, north alignment, shadow preference and speed remain unchanged. Returning to Sun and using Enable, a time preset or Play explicitly applies the solar view again.

Keep settings when leaving preserves the chosen Lighting mode and lamps. It does not retain a second, unrelated solar brightness multiplier. Active rain lamps and their saved post-rain state follow the existing rain lifecycle.

The synchronous Lighting exit also records that its visibility change was handled. This prevents a delayed hidden-panel observer from switching off a newly selected Sun view during a same-turn shared-view transition.

No geometry, movement physics, door assignments, camera pose, navigation mode or saved photo records are changed.

## Validation

- `node tools/test_sun_suspend_v126.cjs`: releases animation frames; preserves all solar selections; repeated suspension is a no-op; re-enabling does not unexpectedly restart playback.
- `node tools/test_sun_lighting_handoff_v126.cjs`: actual model daylight after solar sunset is 1 for Day, and 0.1 for retained Night; real Lighting entry/preset/close handlers; Keep and rain behavior; deferred observer handoff; camera, layers, navigation and photo state preservation.
- Existing `tools/test_sun_simulation_v62.cjs` passes.
- Existing `tools/test_lighting_v124.cjs` passes with all 40 actual door assemblies, 22 toilet ventilation apertures, default and retained lighting exits, and rain transitions.
- The guarded `tools/patch_lifecycle_v126.cjs` is idempotent and supports already partially applied v126 patches.

Scene checks run with a lightweight DOM and the actual model/solar code. They do not claim browser pixels or physical illumination accuracy. Full-model VM initialization uses a 120-second test allowance without changing behavior assertions.
