# Campus improvements · 8 November 2026

Baseline: existing Site version114, source commit `64e05b33c76f93513f1cd134577e4c9fc3629a06`. Site project `private-reference-omitted`. Existing public audience retained. Publication is an explicit version deployment; automatic deployment is not enabled.

## User-visible changes

- Living School: obstacle-aware campus journeys, staggered group departures, teachers, lesson/break/lunch/gathering destinations and short recurring trips. Indoor occupants remain visible. Separate playback speeds and paused share restoration.
- Evacuation: optional illustrative school-day/event presets, individual class counts, per-session completed-run comparisons with matched starts,95% and final arrival times, peak indoor waiting and actual exit usage. Existing movement solver,48/room default,100/room maximum and16× stay intact.
- Airflow: four opening presets act on the physical windows, calm/breeze and wind-path assumptions, four matched45-minute CO2 curves and values. Default opening assumptions preserved. This is a mass-balance illustration, not CFD or a guarantee of actual concentration.
- Support: one dated public budget/facts source; furniture quantities and five water/lighting budget scopes; synchronized in-model cards and panel details. BOQ references distinguish labour/loading allowances from unconfirmed delivered-and-installed item prices. No funding or supplier quotation invented.
- Photos: per-building checklist for openings, walls, roof, furniture and ground; linked photo evidence; device-local review status/notes and JSON exchange. No automatic claim of verified geometry; existing model and camera records are preserved.
- Explore: primary views remain visible and detailed views/settings move into a disclosure. Automatic rendering quality responds to actual JavaScript drawing cost with hysteresis; manually selected quality remains fixed.
- Share view: explicit Copy link action captures bounded camera/layers/section and active simulation settings. Opening a link restores a paused setup, not the progress/history of a running simulation. Personal photo notes, saved camera records, names, company text and review notes are excluded. Links do not change Site access.

## Source and offline behavior

The unchanged2,585,889-byte model data script is separately cacheable. HTML falls from about4.38MB to1.80MB; total initial source bytes do not shrink by the same amount. Geometry SHA256: `03b6dbdb47e4453299d9dc3e8a25e85d0de51fdb062f7f57b432769953e295ee`.

Portable HTML bundles model data, all authored scripts, stylesheets and reference-image bytes in execution order. Offline re-export remains self-contained. Existing test harness slots are preserved through `tools/model-script-source.cjs`.

## Verification

Targeted tests cover Living School obstacle/person clearance and route movement, evacuation480/948-person arrival/clearance, unchanged trajectories when adding measurement, matching comparisons and population presets, airflow mass balance/weather scenarios, exact BOQ calculations and quantity scope, photo-review persistence/sanitization, adaptive-quality hysteresis and retained DOM handlers, and shared-view validation/roundtrips/private-data exclusion.

The extended Living School regression checks329 occupants: all physically reach their gathering positions in138.50 model seconds and their lesson positions in123.65 model seconds after switching. Break and lunch continue short group trips. Door approaches and narrow aisles are excluded from resting places; blocked detours retrace previous clear steps. These are illustrative model times.

Existing integration checks cover20 ordered simulation handoffs and20 Photos handoffs, saved/draft camera preservation, keyboard focus/release, photo navigation, overlay, Ctrl+Z,10angle presets, click-versus-hold, construction order, rain routing and door collision. Export checks verify exact script/CSS/image bytes, ordering, offline re-export and failed-export cleanup. Node scene checks do not establish visual/GPU correctness.

Managed preview currently returns a loopback address that opens another project in the browser; local endpoint is unavailable from the executor. This is an environment routing limitation. Browser review of the published Site is recorded separately after deployment.

See the focused feature documents in this directory for algorithms, assumptions and limits. Historical notes in earlier documentation describe older versions and do not override this baseline/current test evidence.
