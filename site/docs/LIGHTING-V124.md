# Lighting v124

Lighting now returns to daylight with the room, board and veranda lights off when the panel closes. The compact controls expose **Keep settings when leaving**. This opt-in lasts for the page session; it is deliberately absent from share links. Lamp output, dimmer and layout preferences, actual door positions and the camera are preserved on exit.

The close button, Lighting toggle, Escape, photo review and the simulation toolbar use the same exit behavior. Other simulations close the toolbar before saving their own scene. If rain is already running, a Lighting exit updates rain's saved return state without interrupting its active weather lighting; opting in retains the original state through rain.

T01 now has 13 warm aperture glows and short diffuse rays in the real gaps between its modeled front, wide and rear ventilation piers. T02 uses its nine real front, rear and end transom rectangles. A transom carried by a door disappears from the fixed doorway when that door opens; the existing full-door spill takes over. These additions replace the previous small, arbitrary toilet ground circles. Kitchen and food-storage glazing and all their opening-door projections continue to use the existing modeled aperture bounds. Opaque kitchen shutters do not transmit light.

The compact Open doors / Close doors actions operate the existing door assemblies. No duplicate doors, new swing assumptions or camera jumps were introduced. Testing the actual compact click handlers confirms that all 40 room-door assemblies, including the Other rooms target, show the corresponding closed or swung leaf geometry and immediately update aperture spill. Teacher-room fixtures are exterior veranda lamps, so they do not invent interior door emitters.

Validation:

- `node tools/test_lighting_v124.cjs`: actual compact button handlers; 40 moved door assemblies and changed bounds; 22 vent/transom apertures within modeled edges; kitchen/storage glass paths; day, night and dimmer gating; X, toggle, Escape and cross-simulation exit; Keep checkbox; rain restoration.
- `node tools/test_light_quick_controls_v121.cjs`: existing target, side, gate, camera and geometry regressions.
- `node tools/test_lighting_paths_v45.cjs`: existing room/aperture paths, continuous dimmer output and exclusive closed-glass/open-door projections.
- `tools/patch_lighting_v124.cjs`: guarded, idempotent inline scene migration.

These are illustrative lighting effects, not a lux calculation or measured photometry. The automated scene tests use a mocked DOM and CPU visibility checks; actual browser appearance is reviewed separately.
