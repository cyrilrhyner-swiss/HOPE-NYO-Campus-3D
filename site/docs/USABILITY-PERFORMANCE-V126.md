# Campus usability and rendering v126

Baseline: published Site version 125, source commit `0a27741aad0f9d11ee57c177027d71c6c9f2774e`.

## Changes

- The minimized phone simulation panel retains one Play/Pause control, forwarding to the simulation's existing control. Rain uses Pause/Resume. No second clock, physics loop or state copy is introduced. Disabled and completed states follow the original controls.
- Airflow speed labels have a reserved readable width; door and lighting actions have44 px minimum touch targets. The compact Lighting panel prioritizes actual controls; its optional keep-on-exit preference remains available in the expanded panel.
- Lighting suspends solar shading on entry and explicit daylight presets, preserving the selected solar date, time and north alignment. This prevents a sunset preview from leaving Day dark. Keep settings retains the selected Lighting state.
- Canvas rendering rejects only whole meshes proven outside the camera frustum before projecting their triangles. Solar casters are still selected independently, including offscreen buildings. This does not change model geometry or simulation time steps.
- Equal photo comparison offers an optional vertically stacked layout. Side-by-side remains the default. Both views retain identical pixel dimensions and the original photo aspect ratio. Existing disclosure states are restored when leaving equal comparison, and camera/notes are not modified.

## Verification

Feature regressions cover playback forwarding and observer settling; solar/lighting/rain transitions; conservative mesh rejection and real-scene projection identity; 108 photo/frame geometries across desktop, portrait and short landscape sizes; navigation/undo and export compatibility. Detailed rendering metrics and feature reports accompany this record.

Browser QA checks the integrated controls and layouts. A compact CSS viewport obtained with browser zoom tests responsive controls; it does not emulate physical-phone touch performance. These are illustrative campus simulations, not measured environmental data or certified evacuation predictions.

Publication remains manual and preserves the existing Site audience.

Final checks passed: original model-data byte identity, photo navigation and undo, portable export (44 scripts, 10 stylesheets, 255 original photos, 162 display images), and 40 simulation/photo handoffs. The final compact browser check confirmed visible Pause/Play while minimized, retained 20 min/s selection, daylight after a solar-sunset handoff, equal 196 × 147 px stacked frames at the tested landscape viewport, and restored disclosure state.
