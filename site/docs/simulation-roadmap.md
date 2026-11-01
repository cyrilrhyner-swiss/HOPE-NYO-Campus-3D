# HOPE campus simulation work

Authorised scope: add one missing simulation per pass, then review and improve the integrated result. Work in this existing Site only: `appgprj_6ae031064a0c8191b170ef79fd438b08`.

## Progress

- [x] Sun & Shadow: implemented; project north reference corrected.
- [x] Original Photos tools retained. The duplicate Reality Comparison simulation was removed at Cyril's request; do not re-add it.
- [x] Construction Timeline — nine illustrative phases, play/pause/speed, phase steps, before/complete, cutaway and four camera presets.
- [x] Evacuation — current furniture/door room-to-threshold study; blocked starts and queues remain visible.
- [x] Living School — fictional courtyard gathering, break and outdoor lesson; 18+2 / 6+1 density.
- [x] Airflow & CO₂ — gross model volumes, exact transient mass balance, adjustable assumptions and vent-band particles.
- [x] Support Our School — dated facts, room-scope explorer and official homepage; unverified financial claims omitted.
- [ ] Integration, functional, visual and performance review.
- [x] Ordered simulation/Photos handoffs and state restoration; rain roof inventory.
- [x] Export asset/script byte preservation, failed-export request cleanup and playback idle cleanup.
- [x] Simulation keyboard release/focus boundaries and compact 320 × 568 panel review.
- [x] Two unsaved Photos drafts across all simulation handoffs; partial/stale/invalid imports; isolated browser note editing and import API.
- [ ] Full-size portable browser loading, native file-picker import and physical touch/GPU checks.

The time-limited hourly task starts at 00:09 Europe/Zurich on 1 November 2026 and has eight scheduled runs. It resumes the first incomplete item; once the five additions are complete, spend remaining runs on substantive review/fixes. Check actual source and deployment before relying on this checklist. Avoid concurrent overwrites; fetch the latest source before each pass and reconcile remote changes before publishing.

## Preserve

- Current building/site geometry, all photo source files and saved camera schema.
- Original Photos tools and camera alignment precedence.
- Walk/Fly/Orbit, Select/Pan, mouse, keyboard, speed memory, doors and gate controls.
- Existing lighting, rainwater, trees and visibility filters. Optional simulation entry/exit must restore the prior view and state cleanly.
- Compact English interface; do not restore the removed long notices/summaries.
- Shared geography in `dist/assets/hope-geo-reference.js`: permanent project northOffset **+68°**, azimuthSign **−1**, satellite uncertainty about **±2°**. The world/view has mirrored handedness. Use `direction(azimuth, altitude)` / `get().northVector` and `eastVector`; never substitute the old `azimuth + offset` formula. Ignore the legacy `hope.sun.northOffset` key. Kigali time is UTC+2; the geographical position is still an approximate Ngarama proxy, not a surveyed school GPS point.

## Implementation requirements

Construction: use the current R28/updated proposal B meshes, reveal nine phases from site preparation through complete building, with progress, play/pause/speed, phase steps, before/after and camera presets. Planned dates 21 December 2026–15 February 2027 are targets; phase durations and missing construction substructures must be marked illustrative, never actual progress or an approved construction method. Reuse the final design and restore it exactly on exit. Do not infer costs from geometry.

Evacuation: inspect current furniture and both modelled doors per room before routing up to 46 pupils/class. Do not invent exits or route through desks/walls. Show congestion and blocked/uncertain routes; calm fictional occupants, optional display. Illustrative movement/elapsed time is not egress certification. Keep route assumptions inspectable.

Living School: fictional non-identifiable children/teachers, logical campus paths and daily activity presets. Avoid teleporting through buildings. Optional reduced density. Reuse verified routing only where applicable without coupling lifecycles unnecessarily.

Airflow & CO₂: read actual room volume. Reproducible transient CO₂ mass balance with adjustable outdoor concentration, occupancy, generation and assumed airflow/ACH, plus chart. Window opening alone does not establish an exact airflow. Show schematic streams through actual openings; do not assume rooflights open. Distinguish calculated mass balance from illustrative airflow; no unverified CFD or compliance claims.

Support Our School: dated verified HOPE facts and accessible verified BOQ only. About 150 pupils is dated founder evidence; 138 places is nominal model capacity. Donation allocation wording conflicts across accessible sources (see Support pass below); do not assert percentages until reconciled. No invented costs, funding, exchange rates, sponsors or payment links. Existing official HOPE site link is acceptable. Keep financial data easy to update; no claim of live accounting.

## Verification notes

First construction pass: early phases use schematic setting-out, trench and footing markers because detailed below-ground construction geometry is absent. Later phases reuse the existing proposal meshes; the completed visible mesh IDs and raw geometry match the original final model. Rising masonry is consistent in rendering, shadows, picking and walking collisions. Roof rainwater components appear with services. Timeline exit restores prior campus/layer/cutaway, camera/navigation, photo-review, rainwater and lighting state. Targeted engine/UI tests and existing north, doorway, solar-render and rain-clock checks pass. Browser samples at 0%, 40%, 100%, cutaway and exit worked in the Canvas2D fallback. GPU shadow appearance/performance remains unverified here. Next addition: Living School.

Rain integration correction: physical weather interception excludes retired legacy proposal roofs and follows the installed roof phase. A visual cutaway does not remove a physically installed roof from rainfall. Phase changes refresh drop/splash geometry without advancing the rain clock or changing its settings.

Use the existing meaningful tests in `tools/` and add targeted lifecycle/integration checks for new behaviour. The old VM bootstrap harness injects host `JSON`, which causes the strict camera store to reject embedded records as non-plain; omit host JSON to use VM-native JSON when testing saved-camera behaviour. Keep project geometry unchanged and test 0%, intermediates,100% and exit.

Managed browser QA uses the Sites preview and cua_repl. In this environment the browser has used Canvas2D; WebGL projected shadows and GPU performance have not been visually confirmed. Report that limitation accurately instead of implying visual verification. Group only essential unresolved questions and report concise substantive changes.


## Evacuation pass — 1 November 2026

Implemented optional 138-pupil study (1–46 per room), play/pause/reset, three assumed body widths, both/rear/courtyard exit scenarios, inspectable route traces on compact plan and batched 3D markers. Uses current room coordinates, all 24 desk/bench pairs per room including spare, teacher furniture and shelf markers, and six actual 1.20 m nominal doors. Multi-source 0.08 m grid search inflates obstacles by body radius; swept segment checks avoid corner cutting. Fixed 0.05 s steps, assumed calm speed 0.8 m/s and occupant separation; waits/deadlocks remain visible. Stops at door thresholds, not an invented assembly point. Door scenarios update only existing door controls and restore prior individual states. Manual door changes pause playback until Reset.

Default diagnostic: 138 standing starts, 108 geometrically infeasible under the assumed 0.36 m body width, 30 reach thresholds by 60 illustrative seconds. This is strongly dependent on the standing-start assumption (0.19 m behind bench), conservative footprint inflation and current cramped layout; not a measured evacuation time or certification. The 0.275 m row gaps are narrower than the assumed bodies. No seating-extraction, smoke, alarm/reaction, assisted-evacuation or accessibility model.

Verification: real-source VM tests pass for nine width/exit combinations; valid route segments avoid furniture/walls, participants move to actual door thresholds, blocked participants remain reported. Original mesh buffers/hidden states, individual door states, rain clock, layers/section/camera and Orbit/Walk/Fly/Photos restoration pass. Existing construction engine/UI and geographic-compass checks pass. Managed browser verified open, playback, rear-only selection, queues and cutaway markers/plan in Canvas2D. WebGL/GPU shadows and performance remain unverified. Browser input sometimes reports protocol timeouts despite applying actions; do not classify those as application crashes.

Essential unresolved items (group for future review, no decision needed to continue): confirm occupied seating-to-standing clearances and revised furniture access; confirm exterior paths, steps/ramps and safe assembly location; have a locally qualified reviewer assess egress/accessibility. Keep geometry unchanged until a revised layout is approved. Next pass: Living School, using only feasible routes and fictional occupants; do not treat blocked classroom starts as solved.


## Living School pass — 1 November 2026

Added an independent optional Living School scene with anonymous, schematic pupils/teachers: Morning gathering, Break time and Outdoor lesson. Normal density is 18 pupils + 2 teachers; reduced density is 6 + 1, explicitly illustrative and unrelated to actual attendance. No real identities or schedules. Uses the modelled courtyard only (X25–46 / Z15–33); no invented building entrances, indoor classroom access, road crossing or assembly point. The unresolved evacuation layout remains unchanged.

Routing: 0.4 m cardinal grid over the largest connected courtyard area; swept checks every <=0.08 m. Static obstacle snapshot comes from existing architectural walking barriers intersecting torso height, inflated by 0.30 m, plus all authored courtyard/source-tree trunks, even when visually faded/hidden. Navigation controls are not modified. Fixed 0.05 s steps, assumed speeds 0.8 m/s pupils / 0.65 m/s teachers and 0.52 m separation. Activity changes compute new routes from current positions; no teleporting. Density changes and Restart explicitly reset the fictional scene. Congestion remains visible; this is not a predictive crowd/occupancy model. Outdoor landscape levels, planted areas and path surfaces remain approximate; the restricted courtyard grid is an illustrative walkable zone, not a surveyed footpath network.

Three small dynamic mesh batches, no source geometry changes. Canvas2D updates are limited to about 2.5 Hz; WebGL requests up to 10 Hz. Removed duplicate immediate redraw/scheduled redraw during activity playback. Simulation time can lag wall time on slower devices. Optional entry/exit restores camera, layers, section, special review state and Photos. Original doors, geographic reference, lighting and rain clock remain untouched. Entering Construction/Evacuation/Photos/rain/light tools leaves Living School first. Hidden tab/page suspends playback.

Verification: real-source Node VM tests pass for both densities and three activities, with segment obstacle checks, no overlapping occupants, continuity on activity change, and mesh-buffer/hidden-state/door/rain preservation. Orbit, Walk, Fly and Photos restoration pass. Existing evacuation, construction and geographic tests retained. Managed preview verified open, Play/Pause, reduced density, Outdoor lesson selection and visible anonymous figures in Canvas2D. GPU shadows and GPU performance remain unverified. Browser protocol timeouts occasionally occur despite successful input; updated state was inspected before continuing.

No new essential questions. Next missing simulation: Airflow & CO₂. Use actual room volumes, adjustable assumed ventilation/generation, reproducible mass balance, and schematic particles only. Preserve the existing unresolved egress questions above.


## Airflow & CO₂ pass — 1 November 2026

Added optional per-room study with adjustable occupants (0–47 incl. teacher), assumed ACH, per-person CO₂ generation (L/s), outdoor/initial CO₂ and 10–240 minute duration. Exact constant-input well-mixed balance: dC/dt = 10⁶G/V + (ACH/3600)(Cout − C), G = N × generation/1000 m³/s. Uses exponential response with expm1 for small ACH; zero ACH uses linear accumulation. Inputs restart the trajectory; slider, Play/Pause, speed and Reset inspect the same reproducible curve. Editing/incomplete inputs cannot leave stale results or particles visible. No thresholds, certification or health/comfort claims.

Volumes extracted from current wall-face room bounds, actual floor mesh top (0 m) and roof mesh plane, integrated over each rectangular room. Gross model volumes CL01/02/03 = 216.1919 / 215.3882 / 216.1919 m³; clear floor areas = 56.15375 / 55.945 / 56.15375 m²; mean roof height = 3.85 m. No ceiling; structural members/furniture are not deducted. These are modelled dimensions, not a surveyed room-volume measurement.

Optional single-batch schematic particles use two existing window ventilation bands on each side at +2.625 m, reversible rear/courtyard flow. Door/glazing/vent/rooflight geometry is unchanged; rooflights are not assumed open. No airflow is inferred from opening area, wind, particle speed or rooflights. Zero assumed ACH hides streams. Cutaway is visual only; physical rain interception is preserved. All simulation exits and existing tool handoffs restore the previous view/section/layers/Photos state, leaving individual door states, north calibration, lights and rain clock untouched. Playback suspends on hidden page. Canvas2D presentation updates at about 2.5 Hz; GPU requests up to 10 Hz, no GPU performance claim.

Verification: analytic tests cover initial conditions, zero-ACH accumulation, source-free half-life, steady state, time composition and tiny ACH; invalid volume/inputs rejected. Real-source tests verify all three volumes and vent-band endpoints, particle suppression, unchanged mesh buffers/hidden flags/doors/rain, and Orbit/Walk/Fly/Photos restoration. Existing construction, evacuation, Living School and north tests pass. Browser Canvas2D verified model volume, 60-minute chart (CL01: 1,412 ppm at 3 ACH; 3,551 ppm at zero ACH under default generation), immediate input reset, room selection, playback/pause, particles and cutaway. Values are conditional examples, not actual measured indoor CO₂. WebGL shadows/GPU performance remain unverified.

Essential open assumptions: confirm as-built floor/roof/ceiling dimensions, vent net free area and measured/engineered outdoor airflow before using this for design; generation depends on occupant size/activity. No immediate user decision needed. Next missing simulation: Support Our School. Verify HOPE facts and latest accessible BOQ; omit unverified financial figures/payment links. Existing evacuation questions remain open.


## Support Our School pass — 1 November 2026

Implemented optional project explorer: classrooms/furniture/water-and-light topics, 0–3 room outline highlights with clearly labelled concept-place counts, overview/CL01–03 cameras, cutaway, dated source/status details and the verified official homepage link. The room slider is an exploration control, not funded/construction progress. Proposal facts are derived from the current model (3 rooms, 46 nominal places/room, 23 occupied double desks + 1 spare). Capacity/access remains unapproved. About 150 pupils is dated to HOPE founder communication of 25 August 2026; it is not a live attendance count. No money input, funding total, sponsor, payment URL or cost-per-place estimate was added.

Evidence checked: Library `libfile_aebaa77ea1f481919df56fcfd4e1e4ee` (founder email PDF, 25 Aug 2026); `libfile_d726a4e05dcc81918c6e82dc7e7b0bdd` (29 Oct concept deck, corroboration); latest matching BOQ `libfile_7b12d6ce33e88191a6765666cab30957`, HOPE_BOQ_Neuaufbau_2026-10-26.xlsx. Search sorted by modification date also showed the older working BOQ/summary below it. Read the rebuilt workbook: own preliminary estimates, 0/29 supplier-priced packages, R12 quantities and obsolete nominal 1.60 × 1.80 m windows / 1.00 × 2.10 m doors. Therefore no range or total is presented as a current-design funding target. BOQ filename/date/status is recorded in the app; no private document or email is published.

Important grouped clarification: reconcile HOPE website administration-cost wording before asserting a donation percentage. The currently served public bundle https://www.hopeducation.org/assets/index-10239a2b.js (checked 1 Nov 2026, SHA256 2aec0289fc3851d7ffd6aab04be2836c95863df8879e8cdfbe9b5d3043baf122) contains a zero-administration statement and separate terms allocating 85% to projects / 15% administration. Founder material and project brief state 100% to projects with admin privately covered. This Site pass does not resolve or edit HOPE’s official website and omits percentage claims. Current priced BOQ, confirmed funding and consistent donation policy are needed before adding financial impact calculations. Do not reuse historical funding memory as current accounting.

Verification: real-source tests pass for 0–3 highlight quantities and actual room bounds, topics/cameras/cutaway, unchanged original buffers/hidden flags, individual doors, light/rain state, Orbit/Walk/Fly/Photos restoration, and optional UI lifecycle. Existing construction, evacuation, Living School, airflow/CO₂ and north tests pass. Managed Canvas2D preview verified panel, slider → 46 places for one highlighted room, furniture/services selection, camera/cutaway updates, compact layout and close/return. GPU shadows/performance remain unverified.

All five requested additions are implemented; overall review is still open. Remaining passes: integration/handoff and restoration review; narrow-screen/keyboard checks; avoid duplicate redraws/idle animation; inspect the original Photos workflow and rain/sun interactions; fix observed blockers before declaring completion. Preserve the removed Reality Comparison state (do not re-add). Retain unresolved evacuation, airflow and funding questions above. No new simulation features are needed.


## Integration review 1 — 1 November 2026

Observed and corrected three lifecycle/performance defects. Public UI/API open calls could previously leave a later simulation active when opening an earlier one directly; the shared session registry now closes/restores the active scene before the next scene captures its baseline. The registry tracks only the five optional presentations; Sun & Shadow remains an independent environmental control. Construction disposal unregisters its session. No geometry, saved-photo schema, geography or financial facts changed.

Evacuation no longer draws both immediately and again in the scene scheduler. Its presentation is throttled to ~2.5 Hz in Canvas2D / up to 10 Hz in WebGL, retaining the same deterministic 0.05 s physics steps; no GPU performance claim. The final source scene now refreshes physical rain interception once after all geometry/retirement passes. Combined testing found that the old startup rain cache retained obsolete roof inventory until construction was first opened; initial and restored complete-scene roof sampling now agree, while rain settings/time remain unchanged.

All five panels focus their close control on open, return focus to Simulations on explicit close/Escape, and avoid stealing focus during a programmatic handoff. Four newer scrolling panels now keep their close header visible. Added spacing between the CO₂ chart unit label and top tick. Browser QA at 375 × 740 via a temporary local iframe page checked narrow-screen airflow scrolling, persistent close control and close/return; desktop checked open focus and Escape focus return. This was a CSS viewport test, not a physical touch-device test. Temporary QA page was removed before packaging.

Added tools/test_simulation_integration_v70.cjs: all 20 ordered transitions and all 20 transitions with original Photos already open restore camera/layers/section/special view, individual doors, lighting and rain state; five focus-return cases, Walk/Fly restoration, source buffer/hidden-flag identity and fixed-step movement equivalence pass. Dynamic weather buffers may be rebuilt from the same physical source roofs; source geometry is not changed. All existing feature, construction controls, rain clock and north tests pass. Managed browser used Canvas2D; WebGL shadows and GPU performance remain unverified.

Review remains open for subsequent passes: original Photos import/export and saved-camera browser checks, playback/visibility/idle-frame review, broader narrow-screen control review and observed-error handling. No new simulations needed. Retain existing design/egress, ventilation, BOQ and donation-policy questions; no additional user decision is required for this pass.


## Photos/export and idle review — 1 November 2026

Corrected the existing portable HTML export: it now embeds all nine authored geographic, sun, session and simulation scripts in execution order, including scripts absent from the startup pristine snapshot. Already embedded scripts remain local on re-export; preview scripts are excluded. A failed/empty script fetch stops the download instead of producing an incomplete model. Three existing February 2024 Street View images were missing from the asset inventory; added their exact bytes/SHA256 metadata and widened image-path substitution to include their descriptive filenames. No source images were recompressed, camera identities changed or saved views removed. The offline export remains large (~125 MB) because all 255 original images are retained.

Construction and Sun & Shadow now fully pause on pagehide and synchronize their Play labels, instead of cancelling frames while retaining a stale playing state. The idle review covers pause, hidden-page, pagehide and exit for construction, evacuation, Living School, airflow and sun; no scheduled playback frames remain and paused time is stable. This checks simulation UI frame queues separately from the campus event-driven renderer, not total GPU/CPU usage.

Verification: tools/test_portable_export_v71.cjs checks all 255 embedded image byte strings, nine script byte strings/order, 85 saved-view records including escaped notes, rejected mismatched photo identities, missing-script errors, initial/trailing script capture, duplicate-free re-export and offline script re-export with fetch forbidden. Import/export runs in an isolated mock store and never changes real browser saved cameras. All 20 ordered scene transitions plus 20 transitions from Photos, source buffers/hidden flags, individual doors, light/rain state, Walk/Fly restoration, original construction/sun controls and north tests pass. tools/test_simulation_idle_v71.cjs records playback cleanup and labels. No geometry, north/Kigali calibration or source camera data changed.

Managed preview: an isolated opaque-origin iframe successfully initialized the exported runtime and all simulation tools with reduced test image payloads. A literal closing-body string initially conflicted with preview HTML injection; escaped it and added a regression check. The full original-image ~125 MB export stalled the managed preview; full offline-file browser loading and photo pixel fidelity are therefore NOT verified. Synthetic camera notes and reduced images existed only in temporary QA copies, removed before packaging. The normal Site preview loaded and original Photos opened with saved-camera indicators; Next selection retained the folder’s 43 saved records. Browser input timeouts still sometimes occurred after applying actions. WebGL shadows/GPU performance remain unverified. Future pass: verify the full download in a suitable browser, original Photos editing/import/export in browser, broader narrow-screen controls and observed-error handling. Existing egress, ventilation, priced BOQ and donation-policy questions remain unresolved; no new simulation is needed.


## Keyboard, compact controls and inventory review — 1 November 2026

Fixed stranded movement-key releases: navigation keyup now runs in window capture before simulation panels stop bubbling. Focus entering the simulation toolbar or any sun/construction/evacuation/living/airflow/support/rain/light panel clears held keys, velocity and touch sticks without changing camera, navigation mode or remembered speed. Sun & Shadow now focuses its close control on UI/API open. Existing scene shortcuts remain active outside panel controls.

Managed Canvas2D review at a 320 × 568 CSS iframe viewport found the evacuation close target was only ~21 × 38 px. Evacuation, Living School, Airflow and Support now use 44 × 44 px close targets on compact screens, minimum 44 px buttons/selects/number fields, scroll containment and scroll padding. All five scenes opened through their original menu entries; the four changed panels had no horizontal overflow. Evacuation's close control stayed visible after scrolling and Escape returned focus to Simulations. This is viewport QA, not a physical touch-device or GPU performance test. The isolated test copy bundled the same nine app scripts because external scripts did not initialize reliably in the opaque-origin preview iframe; source images, geometry and camera records were unchanged. Temporary QA files removed before packaging.

Inventory regression exposed stale assets/manifest.json entries for 22 deleted files. Source commit f28380b explicitly removed 11 photos and their thumbnails at user request. Kept them removed; moved their original metadata to retiredAssets and marked the 11 historical photo declarations removed-at-user-request. The active file inventory now agrees with the existing 255-image in-page export inventory. Photo hashes and saved-camera records remain intact. No missing media was silently substituted or recreated.

Tests: new tools/test_simulation_keyboard_v72.cjs reproduces the original lost release and passes capture-order/focus checks for nine control boundaries, unchanged Fly shortcuts/camera/speed, and solar focus. Existing Walk/Fly, pointer/chord/door clicks, solar UI, idle cleanup and all 40 ordered scene/Photos restoration cases pass. Portable export revalidated nine script byte strings, 255 original image byte strings, 85 saved-view records and active/retired inventory consistency. Full-size ~125 MB standalone browser loading remains unverified after the prior managed-preview stall; WebGL shadows/GPU performance remain unverified. Next review: full-size portable loading and original Photos browser editing/import, then landscape/physical-touch observations if available. Existing egress, ventilation, BOQ and donation-policy questions remain open; no new simulation is needed.


## Offline export failure review — 1 November 2026

Corrected parallel image-worker cleanup in the existing portable HTML exporter. Previously Promise.all returned on the first failure while sibling requests/conversions continued and could report late progress or overlap a retry. The four workers now share an AbortController, retain the first error, stop scheduling additional assets and suppress progress after failure. The exporter waits for all workers to settle before reporting failure or re-enabling the download button. In-flight FileReader/hash work may finish, but cannot publish late progress. No new user-facing controls or simulation features.

New tools/test_export_failures_v73.cjs reproduces the original three-request leak and verifies HTTP failure cancellation, delayed abort settlement with Retry held disabled, original HTTP error retention, truncated-byte/hash rejection and unchanged saved-camera records. The successful full build still embeds all 255 image byte strings, nine script byte strings and 85 camera records; source buffers remain unchanged. All 40 scene/Photos restoration cases pass. Managed Canvas2D preview, with a temporary controlled-fetch fixture, confirmed false/error result, zero active requests, three aborted siblings and enabled retry; original Photos/More options remained available. Fixture removed before packaging. No camera editing/import was performed against real browser storage.

Full-size ~125 MB standalone browser loading remains unverified after the earlier preview stall; physical touch and WebGL/GPU visuals/performance also remain unverified. Next useful review: original Photos editing/import in isolated browser storage, full-size standalone loading in a suitable browser, then landscape/touch checks. All five additions remain implemented. Preserve existing egress, ventilation, BOQ and donation-policy questions; no new simulation is needed.


## Photos draft/import review — 1 November 2026

Added tools/test_photo_drafts_v74.cjs using the actual source and two genuine unsaved photo records with different notes and lens adjustments. All 20 ordered simulation handoffs preserve both drafts, the current photo camera and confirmed records; simulations do not silently save an adjustment. Partial import replaces only its addressed draft, retains the unrelated current draft/camera, skips an older alignment and rejects a mixed valid/invalid source-hash file atomically. Existing 40 view/door/light/rain restoration cases retained.

Managed Canvas2D preview used a temporary copy with localStorage replaced by an in-memory Map before startup. The same source photos, embedded saved cameras and nine authored scripts were used. The importer API loaded a one-photo correction and its note appeared in the original More options editor. Edited the note through the normal UI and Save & Next advanced to the next saved photo. This verifies the core importer and editing path, not the OS file-picker upload or durable device reload. No synthetic changes reached real browser storage or the published source. Preview live reload reset the temporary test memory during the subsequent caption edit, so no extra claim is made about that interrupted browser navigation check.

Observed one remaining text-cleanup defect: the long October provenance/location caption returned dynamically in the main Photos card. Its repeated note is now hidden at creation; underlying evidence, Observed details, folder navigation and all camera/import controls are retained. Browser confirmed hidden=true/display:none in the open October folder. No geometry, source images, saved-camera records, geographic reference or simulation calculations changed. Temporary fixture removed before packaging.

Full-size standalone loading, native file-picker import, physical touch and WebGL/GPU visuals/performance remain unverified. Keep the existing egress, ventilation, current priced BOQ and donation-policy questions open. All five simulation additions remain implemented; continue review only, no new simulation needed.

## Campus simulations and opening controls — 1 November 2026

Evacuation now offers the 2027 block, A, B and all classrooms. It uses the existing modelled furniture and door positions; dynamic rerouting improves movement but does not resolve all crowd queues. Default occupancy is eight per room, adjustable up to 46. A 180 s full-density test with both doors gave 110 of 282 starts at thresholds, 126 blocked starts and 46 unresolved; results are illustrative and not an egress assessment. Existing-building geometry and furniture are approximate.

Living School adds outdoor activity zones near A and B with obstacle-aware routing; some queues can remain. Airflow adds nine selectable rooms, independently remembered four-window/two-door states, opening assumptions and normal/sport/custom activity. Coloured markers indicate assumed openings but do not move 3D sashes or doors. A single-zone model uses illustrative opening-to-ACH assumptions with manual override; wind, ventilation, occupancy and actual indoor CO2 require measurement. The 45 min comparison examples are calibration scenarios, not guaranteed values. Existing-classroom openings and volumes are approximate.

## Simulation interface and campus scenes — 1 November 2026

A single right-side simulation entry now opens all simulations, including rainwater and lighting. Construction has 12 illustrative stages, including reinforcement/formwork before concrete, painting before furniture and a temporary supporter/company completion label. Living School offers up to 300 children, nine teachers and 20 optional visitors using simplified outdoor local motion. Airflow offers opening window sashes and operating doors, with an assumed combined passive-vent/leakage baseline including openings above windows and doors. All opening geometry and rates remain illustrative; nine-room door-state restoration is tested.

Evacuation defaults to 48 pupils plus one teacher per room and supports up to 100 pupils per room. Figures use schematic accessible grid starts rather than desk positions and may overlap; personal interaction and actual crowd density are not simulated. In tests, all 48/100 pupils per room plus teachers reached assembly positions within 180 simulated seconds in the four scopes. Indoor paths were checked against modelled furniture; outdoor route geometry, physical egress and GPU performance are not established. It is an illustration, not a safety assessment.

Support Our School includes interactive furniture and compact illustrated shelves with books/pencils. Prices come from the provided BOQ workbook as unverified references, not current installed/delivered quotes. The three-classroom total is approximately 62.2 million RWF; labour and loading are separately listed, while item-specific delivery/installation and taxes are unconfirmed.


## Evacuation spacing revision — 1 November 2026

Replaces overlap-enabled playback with reserved short movement segments and local spacing checks. Whole-campus routing samples edges against the actual visible walking barriers, including support buildings, furniture, door leaves and trees. Thresholds below 0.4 m are treated as step-over geometry; routes and motion remain illustrative and are not a physical accessibility or egress assessment. Starts are clear model positions rather than assigned seats. Arriving figures fill separate courtyard columns from the far end; incoming traffic is separated from the formation aisle. Playback supports 1/2/4/8×. Optional groups add T02 10, T01 5, former kitchen 5, storage 5, current kitchen 10 and forest 2. Their room regions are approximate. Original scene and door states restore on exit. The spacing test verifies actual routes, body separation, counts and completion at both default and maximum classroom counts.
