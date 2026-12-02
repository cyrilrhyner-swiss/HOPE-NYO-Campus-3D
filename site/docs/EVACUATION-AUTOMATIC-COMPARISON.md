# Automatic door comparison · version 120

Evacuation has a **Compare all 3 door choices** action, available in the compact phone sheet and the full controls. It compares both doors, courtyard doors only and rear doors only using the currently selected population and the exact registered initial positions. It pauses visible playback; it does not advance or repaint the visible people, change the selected population/door option, or move the camera. Results remain in the existing session comparison list. A second click cancels the work. Reset, changing population/exits, changing a physical door switch, closing the simulation, a hidden tab or leaving the page cancels it.

Preparation snapshots each option's physical door obstacles and immediately restores the visible switches. The route planner now exposes a cooperative generator; existing synchronous calls exhaust the same generator. Navigation cells, route fields and person starts yield in bounded chunks. Comparison preparation and 50 ms physics steps run in scheduled slices with an 8 ms target and at most 16 advances per slice. One physics step or geometry snapshot is atomic; this is not a guarantee of a maximum frame time on every device. A cancelled task clears scheduled work and releases its candidate. No worker, independent physics implementation, background timer or persistent comparison data was added.

The initial positions are copied from the current run's starting-position record, including distributed overflow and support-area starts. Single-door alternatives cannot relocate people to improve the outcome. An exact position that cannot reach an available exit is retained and reported as blocked. Unplaced, blocked or unresolved runs remain marked incomplete; they cannot receive a completed last-arrival time or enter the lowest-time ranking. The runner stops at completion or 900 illustrative model seconds per option.

Each result adds:

- last-arrival and 95% assembly time, retaining existing meanings;
- per-room time when everyone has crossed the classroom threshold;
- actual classroom crossings by courtyard/rear exit;
- per-room and overall peak waiting within 1.5 m of the person's assigned door;
- per-room peak indoor waiting and accumulated indoor waiting person-seconds.

Threshold clearance and final assembly are deliberately separate measurements. The 1.5 m door-queue zone is an illustrative measurement definition, not a measured real-school queue. The distance/queue routing heuristic and movement rules remain unchanged. Lowest recorded model time is descriptive; no optimality, real-drill time or egress approval is claimed.

APIs: `hopeEvacuation.compare()`, `cancelComparison()`, `getComparison()`; existing `getRuns()` now includes complete/incomplete state and independent per-room metric copies. Shared settings are unchanged. User notes and identities are not collected.

Verification: `test_evacuation_auto_compare.cjs` exercises cooperative scheduling bounds, cancellation, preparation failure, incomplete results and clearance/queue bookkeeping. `test_evacuation_auto_compare_scene.cjs` uses the actual campus geometry and current-school 150-child/six-teacher setup across all three door options, checking matching starts, completed assembly, preserved visible state and cancellation. Existing comparison/population movement regressions remain applicable.
