# Airflow visuals and faster playback · v124

The airflow view now includes faint, moving traces through the permanent ventilation above windows and doors even when the operable openings are closed. These use the existing scene's registered window-vent and door-vent routes. A zero manual ACH value or the Particles-off switch still suppresses all flow marks.

Two open windows on the same facade now have one connected interior exchange path between their physical openings. A door on that facade joins the chain. Openings on opposite facades retain connected cross-room paths. Single openings have local return loops. Upper and lower secondary strands spread each selected-opening trace through more of the room volume, while lighter background traces remain distinguishable. These are explanatory curves, not CFD streamlines or a prediction of actual air direction.

The playback selector now offers 0.5, 1, 2, 5, 10 and 20 simulated minutes per real second. It changes only the CO₂ clock; particle motion uses its own elapsed playback clock so the arrows remain readable at 20 min/s. Play paints immediately. Pause stops both clocks, and a speed change keeps the concentration, timeline and current view. Live openings, people, activity, weather and calibration behavior are retained.

Implementation: maintained module `hope-airflow-co2.js`; inline scene change via guarded/idempotent `tools/patch_airflow_v124.cjs`. Shared-view airflow speed bounds must include 1200 seconds per second. Release asset copying and shared-file integration are handled by the v124 release preparation.

Validation:

- `tools/test_airflow_speed_v124.cjs`: all six speeds, exact exponential CO₂ balance, changing openings while running, independent particle clock, immediate paint, pause, chart extension and atomic rejection of invalid shared speeds.
- `tools/test_airflow_co2_v68.cjs`: real campus geometry across all nine classrooms, permanent vents, actual opening endpoints, two same-side windows, window-plus-door connections, room-volume control points, finite animated meshes, zero-flow/hidden cleanup, physical sash and door operation, and scene restoration. The former assertion requiring no visible closed-window ventilation is replaced with a permanent-vent assertion.
- Existing continuous-playback and live-activity regressions verify concentration/history continuity and calibration data boundaries.
