# Continuous airflow playback · v120

Play now runs until Pause instead of stopping at the selected chart duration. The bounded **Initial chart span** input (10–240 minutes) remains part of shared setups. A separate runtime chart horizon grows by45minutes when elapsed time reaches its end; **Extend chart +45min** expands the forecast without advancing or resetting the simulation. The chart remains121sample points. The current value is included in axis scaling, so a short peak at the current time cannot be drawn outside the plotted vertical range.

Window, door, weather and wind changes retain elapsed time, current concentration and the exact piecewise mass-balance history, including changes after the first45minutes. Playback resumes when an opening is changed during Play. Pausing and pressing Play resumes from the current value, including at the end of the initial span. The progress slider follows the runtime horizon. Reset, room/occupancy/activity/manual-input edits and applying a calibration intentionally start a new timeline; the main panel and advanced inputs explain that behavior. Public shared settings continue to restore a fresh paused setup and do not contain elapsed history or calibration readings.

For the unified project backup, `hopeAirflowCO2.calibration` exposes:

- `exportObject()`: `{format:'hope-airflow-calibration',version:1,records:[...]}` with canonical numerical/date/opening fields only.
- `validateObject(value)`: validates the complete object, max9unique modeled rooms, and returns a canonical copy without mutation.
- `importJson(text,{replace:false})`: max30KB; atomically rejects invalid/duplicate records before applying. Merge is default; replace supports exact backup restoration/rollback. Imported readings are not applied as active numerical settings or matching measurement claims.
- `getStatus()`: record count and storage availability. Denied device storage retains imported records in the current session.

`node tools/test_airflow_continuous_v120.cjs` runs the real airflow module with a small scene/DOM fixture. It verifies continuous50-minute playback, post-class CO₂ recovery after opening at50minutes, earlier history, pause/resume, forecast extension,250-minute playback with bounded saved inputs/chart samples, explicit reset, and calibration backup validation/replace/storage-denial behavior. Existing mass-balance, scenario and calibration regressions remain applicable. These are behavior checks, not real ventilation or GPU measurements.
