# V83 source import and privacy review — 2026-11-01

## Imported source

The source is the exact historical ChatGPT Site version **83**, Site-side Git commit `56b3fc5627582f82bf0ac3d6555c1e8660d5d6df`. It was read from Work's retained source history, exported into a separate directory and sanitised before any GitHub upload. V40 was not used, and V84–V86 changes are not included. The original source still displays some V63 labels; the Site version/commit mapping, rather than those old UI labels, establishes provenance.

The buildless app is in `site/dist/`. Original development and regression tools are in `site/tools/`. Run `python3 -m http.server 8000 --directory site/dist` from the repository root, then visit `http://localhost:8000`.

## Privacy review

- Omitted **255 original raster files**, totalling **90,133,595 bytes**. This excludes all original photographs and raster reference drawings, including images that might contain identifiable children.
- Replaced every original hosted-media path with one authored, non-photographic SVG placeholder. Reviewed the SVG source: it contains only rectangles and text, with no embedded images, scripts, external references or metadata.
- Regenerated the historical asset manifest, which contained six embedded image indicators, and the portable-export asset list. No original embedded image content is carried forward.
- Removed **157 direct Google Drive source links** so the exported app cannot retrieve private originals through those links.
- Scanned all retained text, including `.cjs` and `.py` files, for actual image data payloads, key patterns and direct private-source URLs. Inspected **125 long base64 literals** for image signatures; these are geometry/model data, not photographic payloads.
- No email addresses, key-like credentials or photo EXIF/GPS fields were found in the imported source scan. The project's intentional campus georeference remains.
- Omitted the production hosting binding and all Git history. No access token, environment file or raw-photo directory is included.

The existing `audit_export.py` is a conservative indicator scan, not a content classifier. It reported 66 review findings during preparation: 62 plain-text `.cjs`/`.py` tools with unrecognised extensions, three MIME-reference findings in HTML/manifests and the SVG placeholder. All were reviewed and cleared using the full-text/payload scan and direct SVG inspection. Empty image data strings in DOM mocks and image MIME types in the export implementation are code, not photographs. This review does not depend on face recognition: all original image bytes were removed.

`site/PRIVACY_EXPORT.json` records exclusions, source identity, retained-file checksums and unchanged geometry hashes.

## Validation

| Check | Result |
| --- | --- |
| `MODEL_MESHES` and `MODEL_LINES` before/after | Canonical JSON SHA-256 values match exactly |
| All authored `src`/`href` asset dependencies | Present locally |
| Original raster files / original embedded image payloads | Zero included |
| Source bootstrap / lighting regression | Passed: all complete inline scripts initialise; 15 room inventories and 12 proposed windows / 6 proposed doors checked |
| Simulation integration regression | Passed: 20 ordered simulation transitions, 20 transitions with Photos open, 5 focus checks, 2 navigation modes, preserved geometry and fixed-step behaviour |
| Photo navigation regression | Passed: movement, turns, speed, ten angle shortcuts, drafts and keyboard focus/release |
| Browser model / photo view | Model rendered in WebGL; photo view displayed the loaded SVG placeholder; observed image sources pointed to the placeholder |
| Browser evacuation smoke check | Opened the V83 whole-campus panel with 478 occupants; Play changed to Pause and elapsed time advanced |

Browser input timed out while the historical V83 evacuation code was busy, then the requested panel/playback state became visible. This is a source-baseline import, not a claim that V83's previously reported evacuation issues are fixed. A complete end-to-end evacuation run and a full mobile manual review were not performed for this import. V86 remains the later live version with newer fixes. Original photo alignment and photo-derived textures cannot be assessed using placeholders.

## GitHub and live Site

The import uses the connected GitHub API, adds a commit on top of the existing private repository history, and checks the branch head and complete tree against local Git blob hashes. The Site-side source SHA above is distinct from the resulting GitHub commit SHA.

No live Site files are edited, no Site version is saved or deployed, no audience changes are made, and no automatic synchronisation/deployment is enabled by this import.
