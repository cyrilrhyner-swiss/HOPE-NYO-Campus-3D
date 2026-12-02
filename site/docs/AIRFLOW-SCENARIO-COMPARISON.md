# Airflow scenario comparison

Added 8 November 2026, based on Site 114.

The four opening presets close both doors and choose closed, one rear window, two rear windows, or one rear and one courtyard window. They operate the existing physical opening controls. Like individual opening changes, choosing a preset preserves the current concentration and elapsed time.

The side-by-side plot computes four separate exact mass-balance curves for 45 minutes. Every curve uses the selected room, occupancy, generation, outdoor concentration and original initial concentration. It does not incorrectly reuse the concentration at an opening change as its baseline. The table provides the final numerical values and assumed ACH. Manual ACH remains available for the main timeline; comparisons explicitly continue to use opening assumptions.

Sensitivity controls multiply only the opening contribution: calm air 0.65, light breeze 1.0 (the previous baseline), breezy 1.4; wind along the façades adds a 0.7 factor. Background exchange remains 0.5 ACH. These are illustrative sensitivity assumptions, not measured weather, CFD, validated ventilation rates, or guaranteed room CO₂ levels. The existing rear/courtyard stream direction reverses the schematic stream without changing the assumed magnitude.

Comparison curves are recomputed only after input changes, not every animation frame. Invalid inputs clear both plots and comparison results.

`hopeAirflowCO2.getSettings()` returns version 1 settings; `applySettings(settings)` validates the complete structure before mutation, opens when necessary, and resets paused. It shares inputs and openings, not the elapsed timeline. Fields: room (index 0–8), occupants, activity, generation, outdoor, initial, duration, ventMode, ach, windows (4 booleans), doors (2 booleans), weather, wind, direction, speed, particles, cutaway.

Validation: `tools/test_airflow_co2_v68.cjs` covers existing geometry, opening animation, continuity and state restoration. `tools/test_airflow_scenarios.cjs` covers weather sensitivity, four equivalent 45-minute baselines, zero-occupancy balance, scenario/weather concentration continuity, manual-mode distinction, share-setting round trips and atomic rejection of invalid settings. These tests run the real scene in a Node DOM harness and do not verify browser pixels or GPU rendering.
