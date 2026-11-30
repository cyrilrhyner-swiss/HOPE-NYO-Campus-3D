# Photo positioning pass 13 — 17 November 2026

The published review stays at **65 of 80 good (81.25%)**, with 10 needing adjustment and 5 unverified. A good view is a useful approximate match, not a survey. No camera or photo quality classification changed in this pass.

## Office

The school-office lighting room still used pre-V33 X coordinates. Its runtime room bounds and source position now receive the exact existing Block A registration, +2.68370903264467 m X, before fixture generation and aperture/light calculations. The authored record is retained. The lamp, centre and wiring attach 3 mm outside the actual recessed wall. Two incorrect derived light-spill meshes disappear; all unrelated geometry, other lighting rooms and saved cameras remain unchanged.

The May/October facade checks disagree on a possible aperture offset. No opening, tank, roof or camera adjustment was accepted from those diagnostics.

## Kitchen veranda

The middle support moves provisionally from X −6.60 to −7.68 m, matching the visible mint pier between the shutter and doorway in source WA0021. Three pier marks invert to X −7.684/−7.681/−7.688 at the inherited wall plane. With the camera fixed, the post-top discrepancy falls from about 142 to 53 pixels in the 1536×2048 source. This is a photo-based estimate, not an independently measured station.

The original support mesh stays hidden and recoverable. Its replacement keeps the original height, depth, radius, normals and render behavior. Body, openings, canopy, outer supports, planting and cameras are unchanged. Native whole-frame comparison supports the improvement. Neighbor WA0026/27 views retain their framing, but foliage hides the middle station and cannot independently confirm it. No speculative bracket or mint strip was added. WA0021 remains `needs_work` because broader canopy/facade proportions still differ.

## Other photo constraints

- The three-view entrance diagnostic independently refits photo 71's camera. A gate-only relocation still contradicts fixed entrance tree TR07 in photos 39/43. Gate, fence, trees and Block B remain unchanged.
- The cooking-room doorway and exhaust-wall identity remain ambiguous. No partition, flue route or doorway was invented.
- The new 49-to-woodland chain has no strict homography inliers for any of the five unresolved sources. Positive control 49-to-52 reproduces a strong match. All five remain unverified.

Original photo bytes, authored camera records, user saves and the explicit user planting/tank corrections are retained. The review excludes 41 archived references; duplicate 67 remains merged out of the gallery while its source bytes and calibration remain recoverable.

Reproducible reports and bounded runtime checks are in `tools/pass13_*` and the corresponding `review_*_pass13` / `test_*_pass13` scripts.
