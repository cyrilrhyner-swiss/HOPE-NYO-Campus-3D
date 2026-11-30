# Simulation refinements

## Block A façade markings

The courtyard façade uses narrower, straight mint piers aligned with the existing upper piers, plus a level window-head band, informed by the finished-school photographs. The new bands are clipped around the registered windows, doors and ventilation openings. Their widths are visual estimates; existing opening positions and physical walls are retained. `node tools/test_block_a_green_facade.cjs` checks the band geometry and opening clearances.

## Block A courtyard opening adjustment

The pictured doorway and window, together with the adjacent window that would otherwise overlap the moved door, are shifted 0.40 m toward the street. Their matching ventilation bands follow the openings; the two existing classroom partitions remain in place. The remaining brick panel between the adjacent window and the next window is narrower, so its generated photo mural is correspondingly refitted. Positions are model estimates and should not be treated as a field survey.

## Block A doorway correction

The Block A classroom skirting is now cut through the same courtyard door recesses as the adjacent plaster and partition meshes. This removes dark fragments inside two doorways while retaining the classroom partition and skirting elsewhere. The subsequent opening adjustment clears the previously observed doorway overlap with the fixed divider; positions remain photo-estimated. `node tools/test_block_a_skirt.cjs` checks the actual triangle intersections and retained skirting.

The A3 interior finish uses the existing wall faces rather than overlapping plaster surfaces; the A1 exterior end-wall face is culled in the Canvas renderer when viewed from inside, preventing it from painting across the green interior. Window and door opening geometry, outside-facing walls and walk collisions are retained. The focused wall regression checks interior/exterior views and opening coverage.

Baseline for the current pass: published Site version 89, source commit `9354f4975b7f20047e85d5f1c2a97b66aeb55a64`.

## Evacuation

The campus planner now includes classroom furniture as well as walls, open door leaves and trees. Pupils use registered model seats first; seated figures face their desks before playback and stand when they start moving; occupants beyond furniture capacity use separate clear standing positions. Teachers have separate starts. Both doors are load balanced, with a modest preference for courtyard doors. This is a practical visual routing heuristic, not a demonstrated global optimum.

Every route edge and animated move uses swept obstacle clearance. Visible tree trunks are included, while faded construction-conflict trees stay passable as in walking mode. Room routes end at the assigned door. Once clear of the building, each person claims a separate assembly place and follows a direct visible route or a static obstacle detour. Outdoor movement has no shared gateways or future-waypoint reservations. It tests the swept body for each move and immediately steers sideways around other people. Intermediate waypoints are pass-through guides; occupied guides are bypassed. Replanning checks swept clearance along each edge around assembled people. The assembly formation retains broad parallel rows. Gathering positions avoid the current lawn and planter triangle footprints. Spacing is 0.75 m normally and 0.60 m for the maximum crowd. Lack of physical progress triggers a wider route search, preventing two pupils from repeatedly attempting to swap aisle positions. Playback includes 16×.

Ancillary groups total 39: one in each of five T01 and five T02 cubicles, seven in the former kitchen, seven in storage, ten in the current kitchen and five in the forest area. Cubicle starts use the registered fixture inventory rather than one shared toilet-room corner.

The real-scene CPU regression checks planned segments, occupied positions, person spacing, arrival at each person’s own place, outdoor pause durations and low-progress motion on open ground:

| Pupils per classroom | Total people | Arrived | Modelled time |
| --- | ---: | ---: | ---: |
| 48 | 480 | 480 | 79.45 s |
| 100 | 948 | 948 | 98.40 s |

Both runs had zero blocked or unplaced people and no detected wall/table crossings or overlaps. Outdoor stops lasted at most 0.1 s (default) and 0.35 s (maximum). Neither run had stationary queues or repeated low-progress motion on open ground. A 342-person new-block run using only rear doors also cleared in 103.25 s, with a maximum outdoor stop of 0.35 s. Times use the fixed illustrative walking speed and omit reaction, smoke and accessibility behaviour. The model is not a safety assessment. Hardware performance may limit the achieved playback rate.

Classroom colours, per-room arrival counts, assigned door totals, inside/campus/assembly counts, and Campus/Classroom/Assembly camera shortcuts make the routing inspectable. Camera shortcuts preserve the original view on exit.

Run `node tools/test_evacuation_occupied.cjs`; `COUNT=48` or `COUNT=100` selects a single case. `SCOPE=proposal EXITS=rear COUNT=100` checks the new block with only rear doors open.

`node tools/test_evacuation_open_space.cjs` independently checks head-on passing, 64 people crossing in four directions, walking around an assembled group, and bypassing an occupied route guide. The 64-person crossing cleared in 26.1 s with a longest stop of 0.2 s.

`node tools/test_evacuation_corners.cjs` exercises the full outdoor planner around solid building corners. A 72-person, three-direction case cleared in 50.60 s; a 96-person case with two corners and early assembly arrivals cleared in 47.70 s. Both check every 50 ms move for swept wall clearance and person separation. Neither detected open-ground queues or repeated sidestepping; maximum outdoor stops were 0.10 s and 0.25 s respectively.

Crowd queries now use numeric spatial columns instead of creating temporary string keys for every nearby-cell lookup. Outdoor steering reuses its existing neighbourhood query. Cell and person iteration order is retained. A before/after comparison of all 948 people's positions, path indices, arrival flags and waiting flags at each of the first 200 ticks was identical. Measured simulation computation for those 10 modelled seconds fell from 15.23 s to 10.08 s (34%) in this environment. This measures simulation work, not the achieved browser playback rate.

Playback advances fixed 50 ms steps within a short per-frame work budget, so 16× does not process a long backlog before updating the screen. Changing speed clears the old backlog. The displayed waiting count distinguishes waiting inside from brief yielding outside. Departure paths reuse the outdoor fields computed at Reset before searching again. Playback checks the cached exit keys against the live door switches instead of rebuilding scene and furniture inventories every frame; the regression verifies both the cache and automatic pausing when an exit changes.

The static walk grid is reused across resets only while every solid-obstacle coordinate and its ordering match. Changed doors, furniture or visible tree obstacles rebuild it; people, room fields and assembly allocations are still recalculated. Numeric obstacle bins avoid temporary string keys and repeated Set allocation in clearance checks. In one Node run with 480 people, route setup measured about 1.69 s before, 1.27 s on a cold revised grid and 0.54 s with the grid reused. This is a local computation measurement, not a browser playback-speed guarantee. A direct comparison against the prior code matched every starting position, assigned exit and route, plus 200 successive movement ticks; it also sampled 3,000 clearance segments and compared changed/restored obstacles. The full 480- and 948-person occupancy checks and open-space and corner scenarios were rerun. `tools/test_requested_simulation_changes.cjs` retains checks for repeated resets and changed/restored obstacles.

The right-hand Simulations button sits 20 px lower on desktop and 16 px lower relative to the stage switch on smaller screens. The phone toolbar placement test covers the adjusted offsets.

## Other simulations

- Each large new-block window has three framed leaves in its closed state. In the airflow simulation, one window control opens or closes all three leaves together; the outer frame and security grille stay fixed. The opening direction and hardware are illustrative. Existing aperture-level controls and CO₂ calculations are retained.
- Construction shows eight early wall columns, masonry, roof steel, four veranda posts, roof sheets, transparent panels, openings, services, painting, then furniture. Temporary paint props and provisional pipe-support frames were removed. Completion lettering is black geometry on the left wall, driven by the supporter name/company fields.
- Living school uses the whole campus and seeds people inside classrooms as well as outside. A 300-pupil/nine-teacher check found 60 indoor occupants, with all starts clear of obstacles.
- Rainwater includes estimated Block A/B and former kitchen/storage catchments. Block A main roof defaults to an adjustable 60% RT03 / 40% RT01 split; its veranda and former kitchen/storage are allocated to RT02, and Block B to RT01. The unwanted blue pipe drawings have been removed, including the connected blue run toward RT03 and the Block A veranda run toward RT02; the separate grey collectors and new-block alternatives remain. Tank totals retain these unverified allocation assumptions, which do not establish where physical pipes run.
- Support Our School displays projected model price labels for classrooms and furniture. Labels fit the visible model area beside desktop controls or above the mobile sheet, and reposition when the viewport changes. Existing BOQ references are labelled as such; missing installed/delivery rates remain “Price to confirm”.

Additional checks: `test_requested_simulation_changes.cjs`, `test_airflow_co2_v68.cjs`, `test_construction_engine_v65.cjs`, and the simulation transition/Photos/navigation regression. Browser review covers opening leaves, construction stages and inscription, rain allocation controls/tank filling, and changing support price labels.

## Airflow opening behaviour

Each open window or door now contributes a schematic stream at its registered aperture in all nine classrooms. One-sided openings show local illustrative exchange; opposite-side openings can show cross-flow, with an optional reversed direction. Closed windows and doors contribute no visible stream. These paths do not calculate turbulence, measured wind or a CFD solution; background exchange from ventilation blocks remains an assumption. Each window adds an assumed ACH increment, while the cross-flow allowance now applies when either windows or doors are open on opposite sides. Rates remain adjustable via manual ACH and are not measured.

Opening or closing a window or door at a nonzero simulation time preserves the elapsed time and CO₂ concentration. Earlier curve values remain as historical model values and the future forecast uses the new assumed ACH. Input changes other than opening toggles still restart the calculation. Test: `node tools/test_airflow_co2_v68.cjs`. Natural airflow varies with wind, temperature, opening positions and exposure: https://handbook.ashrae.org/Handbooks/F25/IP/F25_Ch16/F25_Ch16_ip.aspx.

### Airflow visual refinement

Airflow is drawn as smooth curved traces with evenly spaced travel, short cyan incoming and amber outgoing trails, and directional tips that remain readable while paused. Faint continuous guides show the path between moving arrows. Local exchange curves stay near their own selected opening; cross-flow curves preserve the selected inlet/outlet aperture endpoints. Thin green opening outlines replace the large marker cubes; closed openings have muted outlines. The airflow camera is more overhead to make the near-side exchange visible. A flow card reports active openings and the current illustrative pattern, and the scene caption carries a persistent colour key.

Three runtime mesh batches keep the overlay bounded. The airflow regression verifies curve endpoints and approximately uniform travel distance, finite geometry across phases, reversal, hidden/zero-ACH clearing, and all nine rooms. Browser review covers local exchange and cross-flow playback. These visual traces remain conceptual; the ventilation and CO₂ assumptions are unchanged.
