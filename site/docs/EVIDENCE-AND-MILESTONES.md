# Photo evidence and actual construction milestones · 9 November 2026

Baseline: Site v118 / `82f91d4de4fa1eca2c3ed5042ad7cf2d4987cd23`.

## Photo review

Photos → Building accuracy checklist now shows the selected detail's existing model evidence and a concrete next check. The guidance draws from the recorded Block A/B, kitchen, roof, cupboard and landscape repairs in `PHOTO-MATCH-BLOCK-A.md` and their existing source-photo IDs. Available corroborating photographs can be viewed directly and attached with an explicit action. A Next detail needing attention button prioritizes an existing measurement gap, then an unreviewed detail.

Guidance does not prefill user observations, attach photographs automatically, mark details checked, or change geometry and cameras. The kitchen's removed false east door is described as an existing source-backed repair; Middle Class orientation, kitchen flue routes, pipe connectivity and actual levels remain tasks where evidence is insufficient. Proposal details request an issued drawing revision rather than pretending that construction photographs already exist. Only photo IDs in the current archive are offered as buttons.

Existing checklist import/export and independent device persistence remain unchanged. Source guidance is public project information; private user notes remain local and only travel through explicit checklist export.

## Construction

Construction Timeline's slider and percentage are explicitly labeled as the animation sequence. Planned target dates remain 21 December 2026–15 February 2027 and do not become reported site dates. The finished-model button does not indicate actual completion.

A separate Actual milestones summary counts recorded completed phases, without inventing a weighted percentage. The optional record has one entry per engine phase: Not recorded, In progress, or Completed · evidence recorded; an observation/completion date; and a photo, report or measurement reference. Completion requires a valid calendar date and at least a five-character evidence reference. This is a user's record, not independent inspection or certification. Defaults have no completed phases. Moving, playing, resetting or finishing the animation cannot change these records, and saving a milestone cannot change the animation.

Records use device storage `hope.construction.milestones.v1` and a separate JSON export/import. Imports update known matching phase IDs only, reject foreign formats and oversized input, and demote unsupported completion claims with missing evidence/date. If saving is unavailable, records remain in the session with a download reminder. They do not include camera data or supporter inscription text and are excluded from the construction `get()` state used for shared-view restoration. No construction milestone is supplied as completed by this change.

## Verification

- `node tools/test_photo_accuracy.cjs`: existing safe storage/evidence/import lifecycle plus source navigation, explicit reference attachment and measurement-priority navigation.
- `node tools/test_construction_milestones.cjs`: explicit completion evidence/date, invalid dates, reload/copy safety, unknown phases, malformed/oversized imports and denied storage.
- `node tools/test_construction_ui_v65.cjs`: existing playback/handoff lifecycle plus actual-record separation, missing-evidence message and explicit save.

These checks exercise application behavior; they do not establish surveyed geometry or browser pixel/GPU correctness.
