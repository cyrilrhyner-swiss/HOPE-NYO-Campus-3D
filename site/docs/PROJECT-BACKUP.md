# Unified device-local project backup

Export workspace → **Project backup** downloads one private JSON file containing:

- saved photo cameras, notes and reset records with original source-photo identities;
- completed marked-corner pairs;
- building photo checklist items and notes;
- actual construction milestone records and evidence references;
- dated raw airflow decay readings and their setup.

The backup does not contain model geometry or original photo files; those remain in the Site/complete offline HTML export. It excludes unsaved camera adjustments and pending unpaired corner selections, so the UI asks the user to save pending edits first. No network request, telemetry, account, automatic upload or public share link is added.

## Restore flow

Choose a JSON file, review section counts against this device, then explicitly choose **Restore these records**. Choosing a file only validates and previews it. Restore replaces the five record stores; it is not an automatic merge. The preview states that unsaved photo adjustments and pending corner marks are cleared. Current camera position, model geometry, lighting, opening states and simulation settings are not restored or changed.

Every section is validated before any store mutation, with the component's current source-photo/phase/room identities. The outer backup rejects foreign formats/projects/versions, missing or unsupported sections, unsafe object keys, non-finite numbers, oversized input, excessive nesting or excessive record counts. The total limit is 5 MiB; component-specific limits still apply. Unknown records that would be dropped by a component validator cause a compatibility error instead of silently reducing the record count.

An exact prior backup is retained in memory when restoring. Unexpected partial failure rolls attempted stores back in reverse order using their exact replacement APIs. The previous-records download remains available after a successful restore or failure. No browser storage write is required for the downloaded file; if device persistence is denied, restored records remain usable in the current session with a reminder to download before leaving.

## Source integration

Load `hope-project-backup.css` and `hope-project-backup.js` after the record stores and shared-view code. The module creates its panel in the existing `exportWorkspace`; it adds no floating navigation. It is included by the existing portable JS/CSS bundler.

`HopeProjectBackup.createController({adapters, now})` provides the pure transaction layer. The installed `hopeProjectBackup` API exposes `exportObject`, non-mutating `inspectJson`, explicit `restoreJson`, and `getRecovery`. The backup format is `hope-nyo-project-backup`, version 1, project `hope-nyo-school`, with dated `sections`.

The construction store/public milestone API now exposes `validateObject`, exact `replaceObject` and `status`. It retains all existing independent milestone import/export and animation separation.

## Verification

- `node tools/test_project_backup.cjs` exercises non-mutating preview, exact restore, validation across all sections before writing, rollback after mutation, recovery-copy isolation, unknown/unsafe/oversized/malformed input and denied-persistence session behavior.
- `node tools/test_project_backup_scene.cjs` uses the actual model and camera/checklist/corner/construction/airflow APIs for private-data roundtrip, unchanged camera/geometry, invalid-file atomicity and public-share exclusion. It also exercises explicit file preview/cancel using the existing DOM harness.

The test harnesses establish data/lifecycle behavior, not browser layout or native file-picker interaction.
