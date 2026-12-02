# Model display photos · version 120

The 3D model uses generated WebP display copies. Low-power quality selects a maximum 1024-pixel edge; Balanced and High select a maximum 2048-pixel edge. Images are never upscaled, and copies without at least 10% encoded-byte savings are skipped. Copies of identical dimensions share one file. Source photos, EXIF-independent displayed orientation, source hashes, original calibration dimensions and Photos comparison sources remain unchanged. Photos is the way to inspect the original evidence image; the model texture is a display copy.

The loader sets the original pixel dimensions before creating the surface and retains those dimensions after decoding/uploading the smaller image. Thus existing pixel coordinates and UV registration still refer to the original image. If a display copy fails to load, the loader tries the original once, then returns the existing base material fallback if that also fails. Existing device-bounded GPU upload sampling is retained.

## Reproduce

Run `python3 tools/build-display-photos.py`, then, after inline application edits, `node tools/install-display-photos.cjs dist/index.html`. The first command only generates display files and its data manifest. The second guarded, idempotent patch installs the lookup, loader and hosted inventories. It does not enable deployment. No source photo is overwritten.

There are 84 original reference photos totaling 60,520,223 encoded bytes. Across those same 84 choices:

| Choice | Encoded bytes | Reduction from originals |
| --- | ---: | ---: |
| Low display | 9,499,186 | 84.3% |
| Balanced / High display | 29,183,316 | 51.8% |

These are aggregate file-size comparisons, not a measured first page load or timing. Only model-requested textures load; reference browsing may request originals separately. The 162 unique display copies add 38,495,566 bytes to the online static package. Generated files have no personal notes or added metadata.

## Offline behavior

Generated assets are marked `displayOnly` in both hosted inventories. Portable export does not fetch or embed those assets. It removes only the display lookup tag, so the exact original photo bytes already embedded in the portable document remain the model's source. This avoids adding another full set of display files to the large self-contained HTML and preserves offline re-export and evidence review. The runtime code safely operates without a display lookup. Original-photo and camera identity checks still use the unchanged source hashes.

## Checks

`node tools/test_display_photos.cjs` checks source hashes against the existing inventory, all generated hashes/byte sizes and decoded WebP dimensions, edge/aspect/no-upscale bounds, minimum transfer saving, idempotent installation, the actual loader's Low/Balanced/High source choice, original registration dimensions, missing-display fallback and offline lookup removal.

The texture-budget test still executes its actual-loader registration assertion. The full portable-export test checks exact embedded original image bytes, script and stylesheet order, no external image references, original saved cameras and offline re-export; it excludes only the explicitly marked online display files from its embedded-image expectation. No GPU pixel or physical Android timing claim is made by these tests.
