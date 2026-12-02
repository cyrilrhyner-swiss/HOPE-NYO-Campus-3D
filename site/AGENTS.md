# HOPE 3D working plan

For model-improvement requests, read `docs/HOPE-3D-Arbeitsplan.md` before choosing the next task. Continue the active work package unless the user changes priorities. Add each round to the progress log and update the next action. In the user update, include focus, changes, verification, remaining issue, next step and the published version when available. Draw camera totals from the active ledger in `docs/qa/photo-positioning-audit-81.json`.

Maintain package status and release metadata in `docs/HOPE-3D-Arbeitspakete.json`. Run `node tools/build-work-progress.cjs` before publishing to refresh the progress page. Include the completed package count and total in each round's report. Mark a package done only after verifying it, and keep reference-dependent packages in `waiting`.
