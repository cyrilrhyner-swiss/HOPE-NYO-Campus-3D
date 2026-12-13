# HOPE field-measurement notebook · GitHub staging · 1 December 2026

## Scope
Added `site/dist/field-measurements.html` as a stand-alone, responsive field notebook linked from the V308 `photo-abgleich.html` and `arbeitsfortschritt.html` pages. The tool helps resolve remaining fixed-endpoint uncertainties: lower canopy edge of Block A, Block B roof edges, RT01/RT02/RT03 locations and main gate pillar triangulation.

## Design constraints
- Ten independent measurements, **all blank by default**. No model-derived dimension is silently presented as field evidence.
- Exact endpoints are described in English, German, French and Spanish; values are in metres, with dot or comma decimal input.
- Evidence code, date, direction/notes and preliminary vs measured/photo-documented status accompany each entry.
- Local browser storage; no network requests, logins, image uploads or tracking. Data can be exported as JSON and UTF-8 CSV. CSV escapes text to reduce formula-injection risks.
- Browser storage may be cleared or unavailable; export is necessary to transfer entries to HOPE/NYO. Measurements are **not professionally certified**.
- Print view and responsive layouts for site visits; the standalone HTML can be saved for offline use.

## Validation
Run `node --test site/tests/field-measurements.test.cjs`. This checks script syntax, unfilled fields, all translations, decimal parsing, data provenance, export safeguards and navigation links. The script also passed an independent V8 syntax check when added.

## Deployment and verification limits
**The repository is a privacy-sanitized export of Site V308, whereas the latest live ChatGPT Site is V311.** This branch is **not** a live site deployment and must not replace V311. The field notebook can be ported into the newest Site source after a fresh synced export. On-device checks are still needed for: Android Safari/Chrome keyboard resizing, local storage restrictions, actual CSV downloads and print layout. The original photo references remain omitted in this GitHub copy.

## Next verified model action
The lower blue canopy edge at Block A still needs height, perpendicular overhang and end offset measured on-site with marked endpoints. Compare its courtyard and storeroom-passage views before changing geometry. Keep the photo confirmation count at **65/78** and completed model packages at **18/18** until actual evidence changes those counts.
