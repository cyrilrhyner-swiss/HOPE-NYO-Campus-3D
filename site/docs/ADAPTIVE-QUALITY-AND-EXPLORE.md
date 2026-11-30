# Automatic quality and simpler Explore controls

Implemented in `hope-adaptive-quality.js` and `.css`. The renderer reports the JavaScript duration of completed draws through `hopeAdaptiveQuality.recordFrame(durationMs, endTimeMs)`. This measures CPU drawing/submission cost, not GPU completion time or frames per second.

Automatic starts at Balanced with WebGL and Low power with the compatibility Canvas2D renderer. Twelve sustained costly draws can lower quality. Recovery to Balanced requires at least 90 cheap draws over 12 continuous seconds. Changes have an eight-second cooldown; long idle gaps and hidden-page events clear the evidence. Auto does not select High automatically. A manual Low, Balanced or High choice stays fixed and is remembered on this device. No periodic background work is introduced.

The renderer must select its frame interval from the actual `renderQuality`, not the quality dropdown's `auto` value. Low power uses a smaller software-renderer raster; all model objects and collision geometry remain present.

Explore keeps the five primary camera choices, camera movement controls, guided visit and help visible. The existing specialist view buttons, building-review controls and tree-display controls are moved intact into “More views & display options”, retaining their listeners, IDs and current preferences. Inspect retains its quality selector; both quality controls stay synchronized.

Checks: `node tools/test_adaptive_quality.cjs` exercises costs, idle/hidden cases, thresholds, recovery and manual choices. `node tools/test_adaptive_quality_ui.cjs` exercises synchronization/persistence and verifies moved controls retain identity/listeners/preferences. Browser verification is performed by the main integration pass.

## Independently cached model data

The 2,585,889-byte data-only script defining `MODEL_MESHES`, `MODEL_LINES` and `CAD_MANIFEST` was extracted unchanged into parser-blocking `assets/hope-model-data.js` at its original position. The HTML dropped from 4,382,857 to 1,797,000 bytes at extraction (approximately 59%); later feature edits may change the HTML size slightly. The extracted bytes match baseline114 SHA-256 `03b6dbdb47e4453299d9dc3e8a25e85d0de51fdb062f7f57b432769953e295ee`, checked by `tools/test_model_externalization.cjs`. Existing portable export accepts `hope-*.js` and embeds it as a data URL in source order. This makes geometry independently cacheable; it does not reduce first-load geometry bytes. The main application IIFE contains photo URLs and should not be extracted without extending portable export's image substitution into external script bytes.

`tools/model-script-source.cjs` lets existing source-level tests load this one data asset while preserving their original inline script indices and explicit module-loading choices. Portable-export regression additionally verifies stylesheet bytes/order, offline re-export without requests, and byte-exact model-script embedding.
