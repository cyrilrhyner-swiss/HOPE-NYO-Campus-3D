# Sun & Shadow visibility · v124

Automatic Low power previously selected a zero-size GPU shadow map, and the Canvas2D fallback provided surface shading only. Sun & Shadow could therefore show no cast shadows even while its time and Play controls worked.

When solar simulation and Shadows are enabled, Low power WebGL now uses a bounded 512 px map. Canvas2D builds a cached 384 px (Low power) or 512 px (other quality) software depth map from the same eligible scene triangles and geographic light matrix as the GPU. The CPU renderer samples it per visible pixel; the legacy painter uses an approximate centroid sample. Surface/geometry buffers are unchanged. Ground and coplanar site surfaces receive shadows rather than casting them. Fixture spill meshes are excluded.

The cache is keyed by light transform, section/construction state and visible caster geometry references, so time, north adjustment, door movement and building visibility can refresh shadows. Disabled or below-horizon solar states draw no software map. The sun direction still comes from the existing geographical reference, including the mirrored campus frame.

Verification:

- `test_sun_fallback_v124.cjs`: geometric occlusion, cache invalidation, independent world-versus-screen projection, actual CPU pixel darkening and exact no-shadow restoration.
- `test_sun_scene_v124.cjs`: actual campus caster triangles, courtyard shadow coverage, morning/afternoon direction change, disable/horizon behavior and a Low power GPU pass using the real pass function with a driver stub.
- Existing seasonal/geographical and lifecycle solar regressions retain their checks. The old CPU-unavailable expectation is updated to reflect the added renderer.

The fallback is a low-resolution visual shadow study. Fine foliage and small details may soften or disappear at this resolution; it is not a photometric or sunlight-hours assessment.
