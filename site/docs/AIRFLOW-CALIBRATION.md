# Airflow: local reading calibration

The opening-based ACH coefficients remain illustrative. The main result now states whether it uses those assumptions, a manual ACH entry, or a two-point decay estimate from user readings. Applying shared numerical settings does not inherit a local measurement claim.

Advanced settings includes a helper for readings taken after the room is vacated, with unchanged openings and steady conditions. It evaluates the inverse of the existing source-free, well-mixed balance:

`ACH = 60 / elapsed_minutes × ln((start_ppm − outdoor_ppm) / (end_ppm − outdoor_ppm))`.

The helper rejects non-finite values, rising readings, readings at/below outdoor concentration, nonpositive intervals, intervals over 240 minutes, results outside 0–30 ACH, and invalid calendar dates. Applying a valid record selects manual ACH, applies the outdoor baseline, and starts a new main timeline. It does not change the four illustrative comparison curves into measured curves. Opening changes still preserve elapsed time and concentration; they remove the matching-reading label when the arrangement differs. Changing the stated weather/wind also removes that label.

The calculation estimates decay under the recorded setup. It does not establish a certified outdoor-air rate: poor mixing, sensor uncertainty and exchange with neighbouring rooms can distort it. No added tracer gas is requested. The technique and single-zone limits are described in the [ASHRAE ventilation and infiltration handbook](https://handbook.ashrae.org/Handbooks/F25/SI/F25_Ch16/F25_Ch16_si.aspx) and [NIST review of ventilation metrics](https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=861499).

One record per modeled room is retained in device-local storage, including its date, raw readings, and selected opening/weather assumptions. Storage denial keeps the record for the current session. Records and dates are excluded from `getSettings()` and shared links; the derived numerical ACH travels with the shared scenario. A saved record is never reapplied automatically on a later visit.

Verification: `node tools/test_airflow_calibration.cjs` checks inversion against known decay curves, atomic rejection of invalid readings/dates, applied ACH/provenance, local storage failure, shared reading exclusion and continuous opening changes. Existing airflow balance/scenario checks remain applicable. These are Node scene/DOM checks, not browser visual or sensor validation.
