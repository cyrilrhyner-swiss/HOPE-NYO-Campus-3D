# Photo positioning review

Working review, 16 November 2026.

Latest status: **54 / 80 active photos good (67.5%, approximately 68%)**, 20 need work and six unverified. Original images and calibration records are retained. Camera defaults are installed through `hope-photo-fit-pilots.js`; visitors' saved views and drafts retain priority.

## Accepted and visually checked

- `oct26_a_oblique` — Block A courtyard approach (v144): constrained standing camera in the original clear Z plane. A mathematically tighter trial behind a nearby wall was rejected.
- `oct26_b_oblique` — Block B courtyard approach: direction, tilt and roll adjusted with the eye and lens unchanged. Window corners and independent check corners improved. Tree and local building differences remain approximate.
- `wa27_0023` — kitchen side entrance: eye position retained; lens and angles balanced against the doorway, near wall corner and roof. `kitchen-west` opens only during this photo, and its prior state returns on exit.
- `oct26_b_p2` — Primary 2 classroom: eye moved 0.43 m toward the entrance, remaining inside the room. Direction and tilt align the window band and board more closely while revealing the near green entrance edge; height, lens and roll retained. Whole-frame live preview was clear.

## Reviewed; retain current camera pending geometry or identification checks

- `p_0515_0043` — entrance toward Block B: gate piers and Block B do not align simultaneously in tested camera-only fits. The illustrative gate/site layout needs checking.
- `oct26_office_tank` — office/RT-03: door/window and roof constraints disagree. Check wall returns and aperture proportions; do not force the camera to the uncertain tank.
- `p_0518_0061` / `p_0518_0066` — different photos currently sharing one reviewed pose. Confirm the visible facade and near corner before fitting.
- `oct26_b_p3` — Primary 3 doorway: threshold trials at X22.1–22.7, Z29.0–29.15 produced large jambs and mismatched board positions in the live model. Retain the existing view; verify room, entry dimensions and board locations before another trial.
- `wa27_0006` — teacher-room entrance/window: current open-door context resolves the old obstruction. A constrained corner fit barely improved and reached room boundaries; check aperture proportions.
- `wa27_0009` — teacher-room doorway: the old all-blue occlusion is already resolved by the current photo-specific open-door state.
- `p_0515_0058` — source is genuinely elevated; retain its high viewpoint.
- `p_0520_0030` and `wa27_0018` — archived, not active review targets.
- `wa27_0024` — kitchen fence passage: live wall/fence sightline is broadly aligned. The actual runtime camera is approximately [-0.973, 1.726, 54.611], direction 86.51°, tilt 3.92°, lens 75°. Do not relocate it using a raw-record or presumed west-side mapping; remaining breeze-block/fence detail differences are geometry/material issues.

Numerical landmark errors help compare candidates; they do not demonstrate surveyed geometry. Accept a candidate only after checking the whole frame and foreground obstructions. Use current, post-correction geometry when identifying model corners.

## Full active-gallery audit, 16 November 2026

All 81 active unique reference photos were reviewed side by side. A good position means the correct identifiable place and face/room, an unobstructed useful view, and reasonable major-feature framing. This is a visual judgement, not pixel-perfect or surveyed registration. Saved ticks were not used as proof.

Baseline v146: 29 good, 46 need work, six unverified. After four accepted camera refinements: **33 / 81 good (40.74%, approximately 41%)**, 42 need work, six unverified. See `docs/qa/photo-positioning-audit-81.json` for every key and reason; nine contact sheets retain the baseline visual record.

Accepted this pass:

- `oct26_b_p1`: fixed-eye/fixed-lens direction and tilt adjustment. Main window band and board now frame reasonably close to the photograph; independently visually checked.
- `p_0518_0051`, `p_0518_0055`, `p_0518_0059`: tilt-only changes to -4°, 0° and -3°. Existing registered camera positions, directions, lenses and rolls retained. Facade/roof height now reasonably matches, independently checked; modest horizontal and tree differences remain.
- `wa27_0017`: the photographed woodland exit opens temporarily in the current representative modeled classroom; the previous door state returns afterward. The photographed classroom number remains unconfirmed, and this partial detail fix does not promote its camera to good.

Next priorities: unresolved room/doorway framing, close building-end views, kitchen detail cameras, and facade/roof geometry where multiple landmarks cannot align together. Six woodland-only references remain unverified because common landmarks are insufficient.

## Additional kitchen and passage refinements

Four more positions passed live whole-frame and independent visual checks: `oct26_kitchen`, `wa27_0027`, `oct26_passage`, and `oct26_kitchen_cooking`. The first three retain their eye positions; the cooking close-up moves inside the kitchen to the east/south of the provisional modeled vessel pair so the right vessel is nearer and larger. Original records remain recoverable.

Result after the kitchen/passage pass: **37 / 81 good (45.68%, approximately 46%)**, 38 need work and six unverified. Good remains a visual camera judgement, not surveyed or pixel-perfect model accuracy.

Block B end-view trials `p_0518_0053` and `p_0518_0057` were rejected for default installation: closer roof/corner anchors still left large whole-frame roof/porch/tank differences. Their previous defaults remain. `oct26_kitchen_flues` cannot be aligned to visible ducts until that currently unmodeled equipment is documented. Teacher A needs a combined doorway/furniture/camera check.

## Garden, woodland exit and opposite-facade pass

Five more views passed whole-frame live and independent visual review: `wa27_0029`, `wa27_0026`, `wa27_0017`, `aRear`, and `oct26_garden`. Three retain their eye positions. The opposite-facade camera moves along the outside wall at a plausible standing height; the garden camera moves approximately two metres while retaining its height and lens. Original raw records and registration remain recoverable. The woodland exit keeps the existing photo-specific open-door context; classroom number remains unconfirmed.

Result: **42 / 81 good (51.85%, approximately 52%)**, 33 need work and six unverified. Source snapshots are in `photo_refinements_pass3_20261116.json`; the per-photo ledger retains each rejection reason.

Rejected without changing defaults: central-garden blank-wall/office mismatch (`wa27_0025`), kitchen blue-door canopy/foliage mismatch (`wa27_0021`), garden path/toilet scale (`wa27_0031`), and Baby Class threshold obstruction (`oct26_a_baby`). The nursery trial’s temporary all-door toggle was returned afterward. T01 needs entry geometry checking before further camera fitting.

## Exterior identity, framing and duplicate pass

Five more references passed independent whole-frame review: `p_0515_0058`, `p_0518_0024`, `p_0518_0045`, `p_0518_0063`, and `p_0518_0061`. The elevated view retains its original 7.758 m height. The 61/66/69 opening pattern, glass doors, blank office return and original source cameras identify Block A rather than the previous Block B/RT01 assignments. Dedicated V33 A presets and photo-specific metadata registration before the A-key index is built leave shared B presets unchanged. 61 is removed from the RT01 context lists. The corrected 66 and 69 angles remain **needs work** because roof/end/tank composition still differs. No model geometry changes were made.

One additional photographic duplicate was confirmed: `tank` is a 586×278 copy of the retained 2560×1182 `p_0518_0053`. Aligned RGB correlation is 0.99954698. The low-resolution copy moves to the archive; its image and original calibration remain. The retained original remains needs work; the old copy’s earlier good label is not transferred.

Current result: **46 / 80 active references good (57.5%, approximately 58%)**, 28 need work and six unverified. This change consists of five new good positions and one archived duplicate previously labeled good.

Nursery 74/76/78 need board/door/room registration checking: the live 76 camera is in A2 while the references are cataloged A3, so a visually similar A2 fit was rejected. Video 79 retains its camera because moving toward the annex spoils the already matched foreground tree. The close-corner 0052 crop has unresolved building identity.

## Nursery room registration and entrance courtyard pass

Three more cameras passed live and independent whole-frame review: `nursery74`, `nursery76`, and `treeEntry`. The May nursery room matches the rear window/door sequence, boards, teacher-desk corner and rooflight in the October Middle Class context. The older A3 attribution relied on unvalidated camera positions; current per-photo registration follows A2 and remains photo-informed rather than surveyed. The historical A3 furniture geometry is retained. Unique V33 camera presets avoid shifting the new poses twice; original raw camera records are untouched. `nursery78` moves to the same matched room as a provisional starting view, but its prominent doorway bars remain unaligned and it is not counted good.

Entrance framing now shows the correct Block B end and long facade at left, Block A at right and the central tree stand. Foreground hedge/fence, planting and ground detail remain approximate.

Result: **49 / 80 good (61.25%, approximately 61%)**, 25 need work and six unverified. No further true duplicates were found. Office, storage, woodland and teacher-room trial candidates were retained only as evidence where whole-frame differences persisted.

Published v152: live defaults for all three accepted cameras match their reviewed eye/lens values. The nursery entrance opens during its matching photos and prior door settings return on exit. Additional outside-threshold trials for nursery78 and Primary3 still expose leaf/frame mismatches; neither is counted good. Rejected trial drafts were restored to published suggested views before handoff.

## Physical doorway clearance and tank silhouette pass

`nursery78` now passes major-feature framing from a physically clear inner threshold camera. Its eye is 57 mm from the nearest glass triangle and 86 mm from the nearest opaque grille; no wall, door, hinge or leaf geometry is moved. The photographed doorway framing is at the left and the room is visible. Modeled bars remain heavier than in the source.

`oct26_storage_wide` now passes after fitting the actual visible tank silhouette rather than its centreline. Earlier centreline-only anchors underestimated apparent cylinder size. The camera clears the foreground tree while keeping Block A, storage, the passage and the full tank/base in reasonable corresponding regions.

Two source-backed local model corrections accompany this pass: Teacher A table/bench sides swap within their existing combined envelope, with tabletop bowls following the table; Primary3 fixed blue door casing is limited to the exterior 30 mm while its inner reveal uses the existing green wall finish. Original geometry buffers, opening/envelope dimensions, inventories, door hinges/leaves and source cameras remain intact. Teacher A and Primary3 camera quality remain needs work until live review of the revised details.

Current result: **51 / 80 good (63.75%, approximately 64%)**, 23 need work and six unverified.

### Live review after the two local detail fixes

Teacher A (`wa27_0005`) now passes: table/bench sides, the clear aisle, door head, right window edge and roof corner frame reasonably. Preserved furniture widths and simplified glazing/recess details remain approximate.

Primary3 (`oct26_b_p3`) passes after balancing eye/lens/direction to expose nearly the full main-board region while retaining the opposite windows and green doorway arch. A first post-finish camera was still rejected for board occlusion. The final camera is outside the wall and clear of the open leaf; the jamb still reads broader at mid-height and roof trusses, furniture and far-door details differ. Baby Class remains needs work after unaccepted doorway/roof trials.

Final pass result: **53 / 80 good (66.25%, approximately 66%)**, 21 need work and six unverified. Four more views pass in this overall pass; no duplicate/photo removal or structural opening changes were made.

Published v154: all four new camera defaults were reloaded and checked live against their reviewed eye/lens values. Both model detail fixes render in the published scene. Original source photos/cameras remain available; unaccepted Baby Class and T01 trial drafts were restored before handoff. T01 raw saved-camera registration is older than its existing reviewed fallback; the translated raw-camera trial is not a new default fix and was not installed.

## Source identity and Teacher B/kitchen detail pass

Unique source details (board writing, two folded tan papers, yellow card and taped diagram) now identify May nursery74/76/78 with October Baby Class / A1. This supersedes the earlier A2 inference from generic repeated room geometry. Their cameras move one bay; original raw records and previous display poses remain recoverable, and this correction does not add to the good count. Their photographed entrance context now opens A1 independently.

`wa27_0025` is Block A office and nursery veranda rather than T01: its recessed green window-left/door-right office and adjoining mural facade identify the subject. A clear current-model starting view replaces the wrong toilet subject, but remains needs work. The distant garden sightline conflicts with current end-wall/toilet/roof relationships; no footprint or structural opening is changed to force it.

Teacher B receives the same source-observed green inner reveal / blue exterior casing finish distinction as Primary3, scoped only to its fixed jambs/head. Kitchen21 opens both photographed front leaves while preserving previous visitor settings; exact swing angles remain estimated. Both camera fits require live review. Kitchen flues remain unplaced because the visible metalwork cannot be assigned to a confirmed wall/hidden route.

### Final live checks for the source identity pass

The relocated A1 nursery78 threshold passes after a small eye correction to Z16.02m, physically clear of glass by31.93mm and grille by46.85mm. Nursery74/76 also retain their good framing in A1. These are corrected existing good views, not three extra successes.

Teacher B (`wa27_0009`) adds one independently checked good camera after its bounded green-reveal finish correction. Kitchen21 receives a provisional photographed-front-side default with both leaves open; roof/canopy and banana foreground differences still fail whole-frame review. Close-storage, Baby Class and flue candidates remain unaccepted; hidden duct routing or building footprints were not invented to force a camera fit.

Current result: **54 / 80 good (67.5%, approximately 68%)**, 20 need work and six unverified. Original photos, calibration records and previous display poses remain recoverable.

Published v156: all six corrected/new camera defaults were reset and checked live against reviewed eye, direction, tilt, roll and lens values. May nursery74/76/78 render in A1 with its photographed entrance context; the office photo title/subject is corrected. Teacher B is the one additional good view. The two provisional office/kitchen views remain explicitly needs work. Rejected Baby/close-storage drafts were restored before handoff.

Remaining source-detail caution: older V21 A3 furniture/decal reconstruction is retained as representative geometry; it must not be reused as proof that the May source room is A3. Current photo identity follows the distinctive Baby/A1 markers.

## Woodland fixed landmarks and A1 doorway pass

Two more cameras pass live and independent whole-frame review: `p_0515_0054` and `p_0515_0060`. Both are tied to the uniquely identified Block B forest veranda source family. The near-left last post/eave and far-right kitchen corner now frame reasonably together from clear standing eyes beyond the veranda end. The modeled prominent tree trunk, generic woodland and ground detail still differ substantially; they are retained as model limitations rather than camera fit anchors.

`wa27_0031` receives a provisional camera matching the near gate opening and distant T02. Its fitted low-held eye is not a surveyed elevation. The dominant modeled crosspath and straight narrow continuation differ from the source's broad curving foreground path, so it remains needs work.

Full-resolution May74, May78 and October Baby sources support moving A1's courtyard hinge to the opposite jamb. The existing opening and closed leaf body/glazing footprint remain unchanged. The asymmetric grille and handle mirror with the hinge; overall grille X bounds change by 1 mm. Only May78 uses an estimated 40-degree partial opening; switching photos restores the previous angle. Same physical meshes, collision barriers and normal open/closed controls remain in use. A1 threshold cameras and the other two affected May views require final live review after publication.

Current checked result: **56 / 80 good (70%)**, 18 need work and six unverified. Originals, raw calibrations and earlier display poses remain recoverable. No additional duplicates were removed in this pass.

### Final published doorway and outdoor checks

Baby Class (`oct26_a_baby`) passes live and independent whole-frame review after the high-Z hinge correction. The safer threshold eye clears the blue leaf by47.79mm, glazing by96.31mm and reveal by104.34mm. Near-left pane, opposite green arch, far windows/door and board frame reasonably. Rooflight appearance, roof steel, furniture and exact arch/leaf widths remain model limitations.

May78 retains its existing good status with the estimated photo-only40-degree angle; its eye clears the leaf by216.51mm and glass by235.32mm. May74/76 also retain their good framing. Door tests verify rigid open/closed hardware, physical collision, CPU visibility/shadow cache refresh, exact angle reset, cosmetic relief visibility and restoration of visitor settings.

All seven affected/provisional camera defaults were reset on publishedv157 and matched their reviewed eye, direction, tilt, roll and lens values at displayed precision. Unaccepted trial drafts were cleared. V158 records the final review metadata; camera and model geometry are unchanged from the checkedv157 scene.

Final result: **57 / 80 good (71.25%, approximately71%)**, 17 need work and six unverified. Three additional good positions in this pass: the two woodland views and Baby Class. The garden path remains explicitly needs work. No further duplicates were archived.

Published **v158** successfully. A final reload verified the Baby Class eye/lens/direction/tilt/roll and visible high-hinge composition against the checked scene. All seven camera defaults matched onv157; v158 changes final review metadata only. See `docs/qa/photo-positioning-pass8-published.json` for source provenance and screenshot references.

## Near garden margin and photographed entrance states · 17 November 2026

The garden path view (`wa27_0031`) now passes local live and independent whole-frame review. Its camera is unchanged. A bounded near soil/grass-margin repair, supported by the path photo, October garden overview and RT03 close view, removes the conspicuous old cross-edge. It preserves the original buffers, fixed fence/T02/buildings and exact distant path triangles; the new near corridor rejoins at Z45.8 m. Twelve small ground-cover triangles over newly bare soil are retired through retained copies. The distant path still bends too little and vegetation differs; eye height, flat ground and exact widths remain unmeasured.

The May entrance photos 0039/0043 now temporarily open the existing gate; T01 temporarily opens its photographed wide green leaf. Previous visitor states return on exit, and same-photo manual choices stay respected. The historical gate leaves may have been folded away or absent; the existing 88-degree gate state and 60-degree toilet leaf angle remain illustrative. No gate, toilet footprint, wall opening or camera changes are forced from these photos. Their full-frame ratings remain needs work.

New checks of the close storage/office tanks, gate/building relation, toilet facade and six wooded views do not establish another safe promotion. Original photos and raw camera records remain intact. Useful B-like architecture is now documented in woodland 25/29, but exact corner/bay registration remains obscured. No additional duplicates were archived.

Current result: **58/80 good (72.5%, approximately 73%)**, 16 need work and six unverified. The neighbouring October garden and RT03 views retain their previous good framing after the local margin repair. Functional tests cover original-buffer preservation, idempotence, exact distant path/seam and independent gate/toilet state restoration.

Published **v159** successfully. The garden view, two neighbouring garden/RT03 views, both gate references and T01 were opened and reset live. Their camera fields match the checked preview; the new garden view matches its reviewed pose at displayed precision. The curved near margin and photographed open states render in the published scene. Final proof and provenance are in `docs/qa/photo-positioning-pass9-published.json`.
