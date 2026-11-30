# Lighting target and door shortcuts (v121)

The Lighting sheet now keeps its target visible in its compact controls. The target selector is connected to the original Lighting selector, and the existing compact light buttons name their current target (for example, “New block lights on”). “Current design” continues to select the new block and is reflected by the visible selector.

“Open doors” and “Close doors” act on room doors in that target. Courtyard and rear toggles are available where those physical sides are known. The buttons report open, closed, or mixed states and show a live count. Targets cover the whole campus, new block, Block A, Block B, and other rooms (kitchens, storage and toilets). Teacher-room doors follow their Block A/B target. Campus gate and access covers are excluded.

All actions use the existing `hopeDoorControls` API. They toggle the existing leaves and use the existing light-aperture visibility rule; no door geometry, simulation restart, camera move, or new lighting calculation is introduced. Controls use at least 44 px touch height.

## Files

- `dist/assets/hope-light-quick-controls.js`
- `dist/assets/hope-light-quick-controls.css`
- `tools/test_light_quick_controls_v121.cjs`

Load this small module after the existing mobile simulation controls. It creates its own compact section and hides only the original, now duplicated target label. The original selector remains the source of truth for the Lighting simulation. The module exposes `hopeLightQuickControls` for regression checks and integration, and `HopeLightDoorTargets.keys` for pure classification checks.

## Validation

Run `node tools/test_light_quick_controls_v121.cjs`. This executes the actual campus model, registered room doors, and Lighting code in the existing Node scene harness. It verifies target isolation, both sides, mixed states, gate exclusion, immediate doorway projection gating, original light-target forwarding, unchanged camera, and unchanged mesh geometry. It does not claim browser pixels, GPU rendering, or mobile layout verification; those require the combined site browser check.
