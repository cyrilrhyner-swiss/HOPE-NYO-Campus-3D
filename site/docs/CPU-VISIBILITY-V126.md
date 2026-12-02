# Canvas visibility filtering — v126

Baseline: published version 125. The Canvas fallback previously projected all triangles in every logically visible mesh on every redraw, including distant objects entirely outside a close classroom view. This also repeated `canRender` after it had already built the visible-mesh list for solar shadows.

`hope-cpu-visibility.js` builds conservative camera half-spaces once per draw and caches world-space bounds by geometry-buffer identity. A mesh is skipped only if its entire bounding box is outside a side or near plane. Near-plane crossings, screen-spanning triangles and the existing four-pixel edge padding remain. There is deliberately no added far-plane clipping. Unknown/nonfinite bounds are retained. Replacing the geometry buffer invalidates bounds automatically. Known animated rain, people, airflow and marker meshes bypass the cache, including hypothetical in-place updates. The photo-correction refresh hook clears static bounds, covering late repairs. Other future code that mutates static buffers in place must call `HopeCpuVisibility.clear()`.

The camera filter runs after solar shadow construction. Off-camera buildings therefore continue casting shadows. Section cuts remain conservative because their clipped geometry is contained inside the original bounds. Source vertices, materials, cameras, routes and simulation time steps are untouched. The initial legacy frame can still render before deferred helpers load; this optimization is primarily for subsequent movement and simulation redraws.

## Validation

- `node tools/test_cpu_visibility_v126.cjs`: side/behind rejection, near-plane intersection, viewport-spanning geometry, edge padding, far geometry, line bounds, invalid input, replaced-buffer invalidation, in-place animated updates and static refresh invalidation.
- `node tools/test_cpu_visibility_scene_v126.cjs`: executes original scene data, then compares the exact ordered projected-face values (including normals, world centers and reciprocal-depth inputs) with filtering on and off for eight real camera views. All comparisons matched. Source buffers were unchanged.
- `tools/patch_cpu_visibility_v126.cjs`: guarded, idempotent inline integration; does not alter solar caster selection.

Measured workload reduction in one Node run:

| View | Triangles omitted before projection | Reduction | Projection baseline → filtered |
| --- | ---: | ---: | ---: |
| Campus overview | 40 | <1% | 877 → 675 ms |
| New block | 47,483 | 9% | 450 → 357 ms |
| Baby classroom | 375,890 | 56% | 296 → 87 ms |
| Middle classroom | 327,826 | 49% | 185 → 99 ms |
| Primary 1 | 157,687 | 23% | 492 → 463 ms |
| Primary 2 | 139,791 | 21% | 431 → 544 ms |
| Block A corner | 73,565 | 11% | 219 → 227 ms |
| Kitchen | 445,400 | 66% | 143 → 74 ms |

Timing is a single-run diagnostic affected by JIT/garbage collection and concurrent work, not a promised device FPS. The stable results are the skipped triangle counts and exact projected-face equality. Pixel rasterization is unchanged and is not included in the timing comparison. Wide views with little rejected geometry may see little benefit.
