# V83 source import workflow — 2026-11-01

The V83 import is now completed; the verification record is [IMPORT_V83_COMPLETE.md](IMPORT_V83_COMPLETE.md).

## Source and scope

- Exact Site-side V83 source commit: `56b3fc5627582f82bf0ac3d6555c1e8660d5d6df`.
- Destination: private `cyrilrhyner-swiss/HOPE-NYO-Campus-3D`, under `site/`.
- This is historical V83 source with media exclusions, not a mirror of live V86.

## Repeatable procedure

1. Run `python3 scripts/sanitise_work_export.py SOURCE_GIT_DIRECTORY EMPTY_OUTPUT_DIRECTORY` in a Work context that can read the source commit. It exports a separate copy, excludes all original raster assets and the production binding, regenerates media manifests, removes direct Google Drive links and checks geometry invariance.
2. Inspect `site/PRIVACY_EXPORT.json`. Review code that mentions image MIME types or contains image-generation test stubs; these are not original photographs.
3. Run `python3 scripts/audit_export.py site` as a conservative indicator scan, then manually classify its findings. A MIME reference alone does not establish that a payload is present. Never bypass an actual photo finding.
4. Run the source bootstrap, simulation integration and photo-navigation checks. Use a clean browser profile/context to check loading and the placeholder before committing.
5. Use GitHub connector blob/tree/commit operations and a non-forced, expected-head update. Preserve existing repository files and history. Verify the new head and complete tree against local file hashes.
6. Keep the live ChatGPT Site unchanged. No deployment or automatic synchronisation is part of this workflow.

## Limitations

Original photo/reference images are intentionally absent. Real-photo alignment and photographic textures cannot be judged from this snapshot. Architectural and engineering simulations remain conceptual.

