# Building accuracy checklist

Implemented 8 November 2026 against Site version 114, source baseline `64e05b33c76f93513f1cd134577e4c9fc3629a06`.

Photos now has a collapsed **Building accuracy checklist** immediately before More options. It keeps five independent checks for each building or the grounds: doors/windows, walls/joins, roof/drainage, furniture, and ground/levels. Each item has a status, source photographs and a short observation or measurement note. The current photo suggests its building when its title identifies one; the building selector remains editable.

All items begin **Needs review**. **Photo checked** requires at least one active source photograph and means the user's visual comparison, not measured geometry or surveyed accuracy. Compare multiple viewpoints before using that status. **Needs measurement** distinguishes missing field information from an unchecked view. The module does not alter geometry, photo source bytes, camera poses, saved calibrations, or previous photo defaults. Earlier camera-fit reviews are not automatically promoted to building verification.

Checklist notes are device-local under `hope.photo.accuracy.v1`. Download creates a separate JSON report; it excludes camera records, camera notes, photographs and personal metadata. Import merges known buildings and aspects, updates matching records, filters obsolete or unknown photo keys, rejects foreign schemas, and returns unsupported statuses to Needs review. Removing the final source photo returns a checked item to Needs review. If device storage is unavailable, notes remain in the session and the panel asks the user to download them. The portable HTML includes the UI and styling, while personal checklist notes travel only through the explicit JSON export.

## API and integration

Load `assets/hope-photo-review.js` after the existing camera bridge and Photo review APIs. Its small stylesheet is embedded in JS for the existing portable-export bundler; `hope-photo-review.css` is an identical authored copy. No additional JS dependencies.

- `hopePhotoAccuracy.getState()` returns selected building, aspect, photo key, checklist open state and storage status.
- `hopePhotoAccuracy.exportObject()` returns the independent checklist JSON.
- `hopePhotoAccuracy.importJson(text)` validates and merges a checklist.
- `hopePhotoAccuracy.refresh()` follows the current photo without modifying it.
- `HopePhotoAccuracyStore` exposes the persistence/validation model for tests.

`node tools/test_photo_accuracy.cjs` covers evidence validation, status transitions, independent building notes, persistence and denial, valid and malformed imports, stale photo identities, local UI lifecycle, no camera mutation, and exact offline stylesheet inclusion. It does not claim browser pixel or GPU verification.

## Remaining evidence work

This change supplies a review record; it does not establish a new building survey. Existing `PHOTO-MATCH-BLOCK-A.md` documents local repairs and camera improvements through November, while some earlier documentation still describes pre-fix evacuation behavior and older populations. Historical records should be read with their dates and recovery commits. Some approximate camera views, Middle Class board orientation, photo-specific furniture and door arrangements, and unlocated kitchen flues remain evidence gaps. Do not alter those to fit a single image without cross-checking another view or a measurement.
