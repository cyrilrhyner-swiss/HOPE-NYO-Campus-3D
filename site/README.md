# HOPE / NYO Campus 3D

This directory is the reviewed GitHub export of Site version 308. The notes below describe the original Site at various points in its history. Photos, photo-derived pixel samples and project PDFs have been replaced with placeholders in this copy. The [V308 import record](../docs/IMPORT_V308.md) documents the included source, how to run it and the verification results.

[Arbeitsplan und Fortschritt](docs/HOPE-3D-Arbeitsplan.md)

## Current improvements · 8 November 2026

Campus journeys, evacuation comparisons, airflow scenarios, scoped donor budget cards, photo-review checklists, automatic rendering quality and shareable views are described in [the current change record](docs/CAMPUS-IMPROVEMENTS-2026-11-08.md). Baseline: Site114, source `64e05b33c76f93513f1cd134577e4c9fc3629a06`. The geometry data is separately cached, while portable HTML embeds all required scripts, styles and photos. Older notes below record historical behavior.

## Navigation refinements · 31 October 2026

In proposal mode, faded conflict trees are passable; other trees remain solid and conflict trees become solid in existing-campus mode. Walk starts at Faster (3.5×) and retains a user's later speed choice independently of Fly. Q/E turn visually left/right in Walk; Fly keeps Q/E for up/down. Holding both mouse buttons pans in the screen plane in Orbit and Fly, and moves along the ground with collision in Walk. Regression checks are `tools/test_walk_v49.cjs`, `tools/test_trees_v49.cjs` and `tools/test_mouse_v49.cjs`; browser/GPU appearance was not tested.

## Entrance gate and road widening · 31 October 2026

The existing frontage opening now has a blue metal gate with vertical bars and a smaller framed section, informed by the supplied February 2024 Street View. Exact leaf widths, height, hinges and current condition are unverified. Both gate leaves operate together through the existing door controls and Walk/Fly interactions.

At the user's request the conceptual road extends 4 m outward from its earlier 5 m width, with a continuous 0.5 m green outer verge. The road now reaches the forest-side frontage; widths and this extension are illustrative and are not a land or road survey. Existing fence axes, entrance location, tanks, buildings and trees are retained.

## Road detail · 31 October 2026

A second February 2024 Street View image informs a road-specific, subtly mottled earth finish, lighter worn centre, darker fence-side shoulder, small fallen leaves and sparse low grass near the storage end. This is visual interpretation, not a road, drainage or tree survey. The existing road footprint, levels, 4 m entrance, fence, trees and tank positions remain unchanged. The supplied screenshot is retained unchanged with its credits. Focused checks: `tools/test_road_detail_v47.cjs`; GPU appearance remains unverified.

## Architectural and street-front details · 31 October 2026

The proposed block now uses the existing mint curved breeze-block pattern with genuine open centres, the same blue roof material as Blocks A/B, and 1.40 m wide translucent roof strips matching Block A. A full-height partition divides the former kitchen/storage into two rooms beside the road-facing door; its precise position, thickness and finish are assumed. Lighting sources and room bounds respect the divider.

The street-front fence follows its unchanged current axes with blue posts and stays, open silver diamond mesh and concrete entrance piers. The existing road surface gains brown earth, small stones and an irregular low grass verge. May 2026 site photos guide the fence, with the supplied February 2024 Street View screenshot providing additional material evidence. Fence dimensions and roadside details are illustrative. The older blue gate is not confirmed in the later photographs, so the existing 4 m entrance remains clear. Tanks, trees, photo viewpoints and road footprint are preserved.

Checks: `tools/test_architecture_v46.cjs`, `tools/test_storage_partition_v46.cjs`, and `tools/test_road_fence_v46.cjs` execute the full source and inspect actual geometry, clear openings, wall joins, room lighting bounds, fence axes and entrance clearance. Node DOM/Canvas mocks do not establish browser/GPU appearance.

## Follow-up refinements · 30 October 2026

Glazed-door transmission now uses each actual pane and switches off its closed-pane projection when that door opens. Unlit windows keep their original transparency in both renderers, and opacity changes continuously with lamp output. Rain uses a paused event clock, deterministic replay, refreshed physical roof sampling, and cached pipe paths. Starting rain preserves night brightness. The light panel shows the selected total luminous flux per classroom without claiming calculated illuminance.

Phone simulation controls sit below the actual campus switch and disappear during photo review. Escape dismisses a simulation panel without triggering the scene's navigation handler. New regression checks are `tools/test_lighting_paths_v45.cjs`, `tools/test_rain_clock_v45.cjs` and `tools/test_mobile_controls_v45.cjs`. They use mocked DOM/Canvas and do not verify browser pixels or GPU rendering.

## Lighting and rain update · 30 October 2026

The lighting controls provide day/evening/night, room switches, a 0–100% dimmer, an assumed 400–4,000 lm comparison range per lamp, and 2/4/6 fixtures per classroom. Lamp geometry, interior lighting and aperture projections share source positions. Additional fixtures and ancillary-room lighting are illustrative, not a surveyed electrical installation or a lux calculation.

The rain preview provides 10/20/50 mm scenarios with pause, replay and stop. World-space rain stops at modelled roofs, water markers follow the conceptual roof/gutter/pipe routes, and rain temporarily applies overcast light and enables room lights. Previous lighting settings are restored afterwards. Event duration, water movement, tank filling and overflow are schematic; the existing unresolved height, connection, collision and outfall caveats remain in the model.

Regression checks are in `tools/test_scene_bootstrap_v44.cjs`, `tools/test_lighting_controls_v44.cjs` and `tools/test_rain_v44.cjs`. They use Node VM mocks; they do not establish browser appearance or physically accurate lighting/drainage.

## Original V33 source notes

Existing campus and unapproved R15 options, October 2026. Static app in `dist/`; original photo bytes are content-addressed under `dist/assets/`.

109 photo references: 25 October images and real video frames, 44 earlier active photos and 40 archived. The original 45 embedded camera records remain intact. Browser-local edits can be exported as angle JSON or a complete calibrated offline HTML.

Working geometric fits: M2 0.67 m courtyard walkway at B, M5 30.70 m between assumed near A/B corners, M6 2.46 m A walkway. Other reported distances remain visible with endpoint uncertainty. The front fence is an estimated diagonal; tank and tree positions are retained. Both R15 options intersect four current HTML tree positions and are marked unapproved.

`tools/` contains the changes and validation records. They were applied to the authoritative V32 source (SHA256 in the build report). The standalone portable V33 export is maintained separately. `dist/index.html` plus its assets is the complete deployable source.

## Classroom furniture study

The three proposed rooms use the four-row, six-double-desk arrangement from HOPE_Furniture_Reviewed_EN.dxf, with one spare set, a teacher table and chair, two boards and two shelf-location markers per room. Markers do not represent 2 m shelves. The 0.275 m gap is between empty furniture footprints; occupied movement, accessibility, chair access and evacuation remain unresolved. Check: `node tools/test_furniture_review_v64.cjs`. Browser preview loaded the updated description; GPU classroom interaction timed out.
