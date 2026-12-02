# Display texture budget and source inventory · 9 November 2026

Baseline: Site version118, commit `82f91d4de4fa1eca2c3ed5042ad7cf2d4987cd23`.

The baseline static package contains 95,311,706 bytes; its 255 JPEG/PNG assets total 90,133,595 bytes. `index.html` is 1,800,792 bytes (529,333 bytes under a local gzip calculation). It declares39 external authored JavaScript sources, totaling3,042,759 bytes, plus1,574,235 bytes of inline executable script. These are source inventory measurements, not the amount fetched on first load. Gallery thumbnails are already lazy loaded.

## Bounded GPU display copies

`v9PhotoUploadPlan` caps wall-photo texture copies to1,024 pixels on the long side in Low power,2,048 in Balanced, and4,096 in High, bounded by `MAX_TEXTURE_SIZE` from the actual graphics device. It does not upscale small sources. The original file and original pixel dimensions stay unchanged for Photos, geometric registration, and portable export. Very large source photos can now be displayed on devices with smaller texture limits rather than failing upload solely because of their source dimensions.

For a4,000 ×3,000 source, a Balanced copy is2,048 ×1,536. Estimated RGBA pixel storage falls from48,000,000 bytes to12,582,912 bytes (73.8%). This estimates the uploaded pixel plane, not total driver or browser memory. The source Image reference is released after upload, allowing collection when the browser no longer needs it. Browser image caches may retain decoded data.

`hopeTexturePerformance.snapshot()` returns the successful texture plans and combined source/upload pixel storage estimates. It runs only when requested and adds no frame loop or telemetry. The selected upload quality is recorded; later quality changes do not automatically reload a photo texture.

Use `node tools/performance-audit.cjs` for the current inventory. Use `node tools/test_performance_texture_budget.cjs` for device-limit, aspect, no-upscale and known-size checks, plus execution of the actual upload loader against a constrained graphics stub. That stub establishes control flow and dimensions, not real GPU pixels. The patch helper is idempotent and guards every insertion anchor.

## Browser measurement limit

A real headless Chromium/Playwright phone attempt against the local Site preview was made with a390 ×844 touch viewport. Chromium terminated before navigation because its process singleton Unix socket was denied (`socket() failed: Operation not permitted`) and crash reporting also reported denied `ptrace`. No load duration, frame rate or screenshot was obtained from this attempt. Source and GPU pixel estimates do not establish phone visual/GPU correctness. The Site owner's browser review records any later successful checks separately.

## Retained evidence and follow-up

Original photographs are intentionally preserved byte-for-byte because the photo review and offline export use their identities. This pass does not claim to reduce the retained evidence package. Further transfer reduction should create separate display derivatives with an explicit original-image action and extend the portable-asset inventory; replacing or recompressing the evidence files would invalidate source hashes.

The release also uses ordered `defer` for trailing feature scripts; geometry data remains blocking before the inline core consumer. Offline export removes loading attributes when embedding scripts and preserves source execution order. Shared Chromium review successfully exercised the actual compact Site at a narrow CSS viewport; it is not a real Android benchmark.
