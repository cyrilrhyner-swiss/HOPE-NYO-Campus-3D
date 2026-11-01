# HOPE – NYO Campus 3D

Private source-control repository for the interactive campus model of Help Organization Pro Education (HOPE) and its partner school in Ngarama, Gatsibo District, Rwanda.

**Live model:** https://hope-nyo-campus-3d.cyrilrhyner.chatgpt.site/

## Project
- Existing school: approximately 150 children.
- Planned extension: three additional classrooms, currently designed for 138 pupil places (46 per classroom); the broader fundraising objective is up to 150 additional children.
- HOPE covers administrative costs privately, so 100% of donations support project work.

## Status
**Historical V83 source imported under `site/` with photographs removed.** The source baseline is Site commit `56b3fc5627582f82bf0ac3d6555c1e8660d5d6df`. This is a privacy-safe historical snapshot, not a mirror of the later live V86 model. There is no automatic synchronisation or deployment.

Serve the model with `python3 -m http.server 8000 --directory site/dist`, then open `http://localhost:8000`. Original photo/reference images appear as labelled placeholders. See [import and privacy review](docs/IMPORT_V83_COMPLETE.md).

## Structure
- `site/` — V83 HTML, CSS, JavaScript, procedural model data, original test tools and a privacy placeholder.
- `docs/` — engineering notes, simulation assumptions and reviewed technical decisions.
- `site/PRIVACY_EXPORT.json` — source provenance, exclusions and SHA-256 checksums.
- `CHANGELOG.md` — recorded releases and validated improvements.

Large photographs, BOQs and original drawing files can remain in the controlled HOPE Google Drive. Do not include identifiable child photos, personal data, private correspondence, or sensitive project documents without deliberate review.

## Version workflow
1. Capture the latest working site source and assets.
2. Commit a dated, verified baseline.
3. Develop each change on a separate branch or tracked commit.
4. Test 3D navigation, photo-overlay alignment, accessibility, mobile layout and simulation behavior.
5. Record what changed and what remains unverified.
6. Keep the existing live ChatGPT Site unchanged until a replacement is independently tested.

**Engineering safety:** Conceptual structural, wind, drainage and electrical simulations are not signed engineering calculations. Actual design and permit documents require review by appropriately licensed local professionals.

