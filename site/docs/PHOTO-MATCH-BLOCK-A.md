# Block A photo match: first review

## Baseline and safeguards

- Recovery point: published Site version 94, source commit `a24c9f3d49a1f867645ff249c7532c15a50cb651`.
- Preserve the user's saved or imported camera views and the original photographs. Default October poses are starting estimates, not surveyed camera positions.
- Keep the user's requested 0.40 m streetward adjustment of the specified courtyard door, neighbouring windows and ventilation assemblies. Existing wall and partition locations remain unchanged unless separately supported and approved through the review.
- Avoid reproducing or embedding photographs of identifiable children in public review material. Source photographs remain in the existing photo archive.

## Photo inventory

| Photo key | View and use | Source reference |
| --- | --- | --- |
| `oct26_a_overview` | Courtyard façade, near frontal; compare the office bay, three classroom entrances, roof, veranda and major opening sequence. | October 2026, `Block A (Nursury).jpeg` |
| `oct26_a_oblique` | Courtyard from the office/garden end; check depth, roof and veranda relationships against the overview. | October 2026, WhatsApp image 12.23.54 |
| `oct26_a_corner` | Courtyard from the construction end; inspect the window surrounds, breeze blocks, end wall, roof edge and veranda steps. | October 2026, WhatsApp image 12.23.47 |
| `p_0518_0051` | Courtyard wide view; secondary reference for overall façade and planting, partly obscured by trees and people. | 18 May 2026, `IMG-20260518-WA0051.jpg` |
| `p_0520_0041` | Opposite façade and support passage; cross-check the other side, without assuming an exact camera match. | 20 May 2026, `IMG-20260520-WA0041.jpg` |
| `aRear` | Opposite façade; secondary opening and roof-edge reference. | 20 May 2026, `IMG-20260520-WA0043.jpg` |
| `p_0520_0047` | Opposite façade and fence; helps assess view direction and context. | 20 May 2026, `IMG-20260520-WA0047.jpg` |
| `p_0520_0051` | Opposite façade; additional check for opening sequence and painted bands. | 20 May 2026, `IMG-20260520-WA0051.jpg` |

Keys identify the existing archive records; captions and camera registrations should not be treated as measured survey data.

## Observations and current limits

The October overview and close corner view show a brick façade, blue windows and doors, a mint-green framing system, a black base, a covered veranda with slender dark posts, and narrow patterned ventilation blocks above the windows. The office end is a recessed green bay. The close corner view also shows the veranda step return and the mint frame continuing around the end wall. The code already models these features, so their presence in a photo alone does not justify adding another object.

The first photograph's starting camera view is misaligned and needs landmark-based registration before its perspective can support a geometry comparison. Use the office corner, the construction-end corner, main and veranda roof edges, and corresponding doorway and window corners. Check a second photograph from an oblique direction. A good fit in one view does not prove that depth, dimensions or locations are measured; tree occlusion, lens distortion, photo perspective and uncertain camera position limit the comparison.

This initial log changes no geometry, openings, camera saves or photographs. Record any later edit with its supporting photo keys, before/after matching method, checks and limits. Unknown physical details remain unverified.

## Preview limitation in this review

The available preview rendered the corner comparison with flat surfaces and incomplete-looking roof occlusion even after selecting high visual quality. This can be caused by the fallback renderer; its appearance is not reliable evidence that the original model lacks brickwork or roof surfaces. A detailed rendering of the same view is needed before a before/after visual comparison can support a façade edit. No camera calibration or geometry change was committed in this pass.

## Camera-only pilot — 2 November 2026

Recovery source is published Site version 98 / commit `add3b783cf90e84d756620dda323221d0413f4a4`. Original image bytes, embedded saved cameras, source geometry and prior opening adjustments are preserved. Two optional suggestions are available in Photos → More options → Assisted camera alignment. They do not replace a saved view automatically. Each preview prepares a recovery download containing the saved-angle bundle plus draft/corner/current-view metadata; users should keep the downloaded file. A Site rollback does not recover device-only camera edits.

The overview uses 12 window corners and two lower-weight veranda tips for fitting, plus six separate window check corners. The oblique photo uses 12 window corners and six separate check corners. Image points are manually estimated (about ±4 px); corresponding model apertures are approximate. The overview field of view remains ambiguous and its 85° suggestion is a bounded trial. The oblique view retains its existing 80° field of view. No unique physical camera calibration or surveyed dimensions are claimed.

| Photo | Fit RMS, before → after | Held-out RMS, before → after |
| --- | --- | --- |
| `oct26_a_overview` | 80.1 → 15.2 px | 66.7 → 8.7 px |
| `oct26_a_oblique` | 69.1 → 6.0 px | 52.1 → 6.5 px |

Metrics use the original 1600 × 1200 images and the embedded starting cameras; a user's current angle may differ. The UI scores against the actual current view and refuses a suggestion if fitting or held-out RMS/maximum error regresses. Both candidates were inspected using the original-photo overlay; facade matching improves, while roof rendering, tree positions and some model proportions still disagree. Those differences do not justify geometry edits in this pass. The oblique photograph provides a second-direction check of the same facade aperture ordering; its mostly coplanar, small image landmarks limit depth certainty.

The reusable fitter solves bounded camera position, direction and optional lens angle from eight or more marked pairs in the UI, preserving the source projection convention. Preview is temporary, restores before navigation/close/reset/import or entering a simulation, and can be kept explicitly as an unsaved draft before the existing Save & Next action. Fit errors are image-registration errors, not construction accuracy. Evidence and coordinates are in `tools/photo_fit_block_a_pilot.json` and `tools/photo_fit_block_a_oblique_check.json`.

Validation: mathematical projection/fit tests, UI preview gates, real-source saved/draft/mesh preservation including five simulation round trips and explicit apply/reset actions, prior Photos draft/undo regressions, and portable export byte checks. Normal review controls and recovery export were exercised in the managed browser. Source photographs and user saves were not batch-replaced.


## Balanced camera refinement — 2 November 2026

Recovery point is Site version 99, source `d257cb542bcfb575fa46912a83be9b78f82a5d8b`. This pass changes display camera defaults only. The original calibration records, original photographs and 3D source meshes stay intact. Factory-source camera records are included with each review so personal angles also retain priority when exported into offline HTML.

Four source-matched review cameras now load directly for unchanged original camera records: Block A overview, Block A courtyard approach, Block A Baby-side corner, and Block B overview. A different saved camera or pending draft takes priority. More options retains Suggested angle / Original saved camera toggles; their state is labelled Reviewed alignment / Original camera. Reset uses the reviewed default and an explicitly selected original can still be compared. Temporary assisted previews restore before either toggle.

| View | Accepted treatment | Fit RMS | Separate check RMS |
| --- | --- | --- | --- |
| A overview | Fixed 75° compromise, eye height 1.65 m, about 3 m beyond Block B courtyard wall | 12.1 px (previous pilot 15.2) | 8.4 px (previous pilot 8.7) |
| A approach | Retain prior reviewed 80° fit; lower-height alternatives did not improve it | 6.0 px | 6.5 px |
| A Baby-side corner | Retain original 94° lens; adjust camera only, low viewpoint | 10.5 px (original 135.7) | 29.3 px (original 110.7) |
| B overview | Retain original 78° lens with standing-height 1.60 m camera | 1.4 px | 3.1 px |

Pixel results refer to the full source images (A corner 1200 × 1600; the others 1600 × 1200). These are image-registration errors with visually estimated points, not dimension or survey accuracy. The A overview trades a negligible window-only residual increase for a more balanced roof/veranda fit and a plausible courtyard position. FOV and camera height remain assumptions because most reliable points lie on the same facade plane.

Browser overlay checks confirmed better broad framing for the overview and corner additions. Remaining discrepancies are retained for the later drawing review: A roof/canopy shape, veranda posts and steps, end-wall openings, and tree/planting placement. The corner still has much larger roof/end-wall discrepancies than window discrepancies; do not use its camera fit to claim those details are correct or that all needed drawing changes will be small. Any drawing edit needs confirmation from another photograph or measured information. No drawing, opening, wall, tree or simulation geometry was changed here.

Reproduction: `node tools/build_photo_camera_reviews.cjs`. Evidence is in the refined A report and B/corner landmark JSON files. Validation covers all four auto-loaded cameras, strict original-source identity, original/suggested navigation, personal saves and drafts, offline embedded custom saves, Reset, preview restoration, mesh preservation, Photos undo/drafts, and byte-preserving portable export.


## Roof-strip set-out and RT03 camera repair — 2 November 2026

Recovery point is Site version 100, source `28e822126d8660cd77a53145cc1571ceb7b9e095`.

The Baby/Middle classroom photographs place the across-roof translucent strips near the room's higher-Z end, above the left rear-window area. Move all three existing Block A strips +2.50 m in Z: `[15.00,16.40]`, `[23.19,24.59]`, `[31.37,32.77]`. Retain their 1.40 m width, 5.77 m across-roof length and original roof slope. These are visually estimated positions, not measured construction dimensions. The actual roof-triangle clipping restores the previous openings as opaque roof; it introduces no overlapping patch. Geometry tests verify original roof area/plane, continuous coverage at the relocated strips, and restoration of all retired openings.

The RT03 photograph (`wa27_0028`, photo 33 in the October folder) was associated with an aerial saved source camera at Y=14.004 m. History confirms a prior ground-level record in commit `1573796` (29 October, 16:05 Swiss time), replaced by the aerial record in `16862e6` (16:30). Versions 98/99/100 retain that aerial tuple unchanged. The user's recollection of an earlier ground-level view is therefore supported. The original image itself is intact.

Restore the earlier ground-level tuple as the reviewed display default, using the exact current factory-record identity and the existing saved/draft priority safeguards. Its eye Y=1.885 m is already in the V33 coordinate frame; apply no further translation. Preserve original notes, layers, saved records and source image. Browser QA confirms a standing view of the tank and roof connection, rather than the aerial view. Its image alignment remains approximate.

An independent real-runtime comparison of all 83 active photos found no camera changes from version 98 to 99; version 100 changed only the four intended reviewed views. The other 79 photo camera/scene states were identical. The legacy 71 m desk-rows record is explicitly retired from all active photo sets; do not reintroduce it. The elevated entrance image is actually photographed from above. Block B's existing tank camera remains an approximate, unreviewed view.

Evidence: `tools/rt03_camera_audit.json`, `tools/photo_camera_history_audit.json`, `tools/desk_rows_camera_audit.json`. Checks include `tools/test_roof_daylight_positions.cjs`, five reviewed-camera source/priority/toggle checks, and portable export byte preservation. No original calibration records or photographs were replaced.


## Green classroom interior finish — 2 November 2026

Recovery point is Site version 101, source `e79bfa1361c239a351dab1a10f295ae9b3afb273`. The Baby/Middle rear classroom wall was missing from V36's interior paint sources after its earlier replacement. Include its actual inward face in the green plaster/dark skirting pass, retaining existing apertures and exterior triangles. Extend the upper interior finish in A1/A2 and the B classrooms using inward counterparts of the exact existing upper wall silhouettes; retain A3's existing finish. Match the existing green `#8ab58e`. The exterior remains brick.

The geometry regression checks room-side coverage, opening masks, single coverage, original wall areas, inward normals and byte-exact exterior faces. The Canvas fallback uses two depth partitions only for an observer inside A1: its solid end-wall plane and floor plane. Drawing polygons are split at these planes so the distant storage building stays behind the green wall, the grey floor covers lower terrain, and the blackboard/furniture stay in front. Source buffers are unchanged. A3 architectural paint also remains visible with photo details hidden. GPU rendering, stored camera data, photographs, windows, doors, roof geometry and exterior materials remain unchanged.


The final browser check traced the remaining brown patch precisely to `R28-STORAGE-WALL-HIGH`, painted over the nearer green end wall by maximum-vertex depth sorting. This was not a missing board backing or classroom finish. The final bounded CPU depth-order regression checks the reported wall pixels, end-wall grid, foreground blackboard and grey floor against physical nearest surfaces; all other viewpoints retain the previous drawing path. Version 102 (`721ed7cba38649a1bc2822563f4339f56d7478d3`) is the intermediate green-finish recovery point.

### Interior appearance repair after version 103

Recovery point: version 103, source `ee3e42b9b79efd1856f95395d415408f3094a099`. The Canvas painter incorrectly drew the opaque blue outer roof over its matching grey underside. Interior observers now omit that fully covered outer sheet and split drawing polygons at the actual sloped underside plane, so the grey roof stays behind the red steel. The paired roof footprints and daylight openings remain unchanged. Exterior, above-roof, roof-off and x-ray views retain their original roof rendering. Match the four V56 A/B upper end-wall infills to the existing interior green `#8ab58e`. Remove the two speculative nursery floor mats while retaining all 16 movable chairs. The floor surface and saved camera views are unchanged.

### Proposal drainage visibility in photo comparisons

Recovery point: version 104, source `f8f338808d37f4557bf4c8907bb8a565a92de7da`. The separate rainwater overlay stored proposal collectors under the tank category and therefore bypassed the hidden proposal stage. Mark all A/B proposal drainage objects at creation, including supports, fittings, arrows and flow markers, and gate their shared rendering on the proposal stage with photo comparison closed. Existing drainage, overflow and general rain keep their prior visibility. Turning Pipes on while Photos is open does not activate the new block. Closing Photos restores the prior stage and drainage preference. Regression: both design variants, photo switches, on/off restoration, unchanged source geometry and saved cameras.

### Kitchen right/east wall: one window, no door

Recovery point: version 105, source `255d3bbb38206d35399de19e6ccae4413e63b667`. WA0020 shows continuous brickwork beside the single barred window. Remove the incorrectly mapped V47 east door and its jambs, restore brick and continuous black plinth, and retain the V60 window's exact set-out, frame, seven bars and glazing. Remove the false door from individual/all-door controls; wall-derived walking and evacuation barriers now close that route. The front double door, west door, roof, band and saved photo cameras remain unchanged. Regression: masonry coverage, window aperture, plinth, door controls and walking barriers with all doors open/closed.

### Correction pass after the 83-photo review

Recovery point: version 106, source `716bfc0ec5e1c9199103b88d34064795583ac0d6`. Canvas fallback now uses reciprocal per-pixel opaque depth, depth-tested transparent faces and clipped lines, bypassing the legacy A1-specific culls/BSP. Off-screen clipped triangles are rejected, opaque batches run near-first and shading is lazy. CPU output is capped at 600,000 pixels and redraws coalesced; dense software views remain slower than WebGL. Source geometry and WebGL remain intact.

Kitchen/veranda grey undersides copy their existing downward roof faces. The dark courtyard soil patch had inverted normals: the corrected copy preserves all nine XYZ positions/depth. Low lawn/woodland cover stays inside existing triangles, excluding paths, slabs and the proposal footprint.

October 16 restores its preserved clear camera; the fitted view was blocked by T01 just 0.75 m from the eye despite low landmark error. Earlier 8 and 17 are visually reviewed entrance improvements. Earlier 40/42 now show ground-level Block B/RT01 with explicitly approximate alignment. Original records, custom saves, drafts and resets remain available. A trial Earlier 9 camera was rejected for showing the wrong side.

Checks: 52 independent world-ray/pixel comparisons, transparency and line depth, all 5,850 ground-cover vertices, soil lighting, kitchen doors/aperture, photo rain visibility, camera preservation and offline asset bundling. Remaining uncertainties include Middle Class board orientation versus camera, other approximate camera views, photo-specific furniture/door arrangements and unlocated kitchen flue routes; do not invent geometry to force these photo matches.
