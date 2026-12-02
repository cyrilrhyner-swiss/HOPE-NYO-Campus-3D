# Lighting view links v122

Lighting view links now retain the selected building target and actual room-door openness, alongside the existing camera, room lights, time-of-day mode and lamp settings. Opening a link reproduces the doorway light projections through the existing door/light APIs; no replacement geometry or separate light calculation is introduced.

The URL uses an explicit allowlist of 40 public room-door IDs. Values must be booleans. The campus entrance gate, access covers, unknown IDs, annotations and private fields are excluded. The target is restricted to whole campus, new block, Block A, Block B or other rooms. Capturing or sanitizing a link does not modify the original settings.

On initial page load, shared views run before the deferred quick-controls module. The original lighting target change handler is used until the quick API is available; later restores use `hopeLightQuickControls.setTarget`. Door states use `hopeDoorControls.setStates`, and the shared camera is applied last. Legacy links without a target or door map preserve the current target and door states.

`node tools/test_share_view.cjs` covers the codec/privacy bounds plus the actual scene: all 40 room-door keys, per-leaf open/closed visibility, immediate aperture projection gating, target handling before and after the quick module loads, full capture/encode/decode/apply roundtrips, gate preservation, legacy links and final camera restoration. Existing rain, airflow, evacuation, living, construction, solar and photo-note checks remain included.
