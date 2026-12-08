# HOPE – NYO Campus 3D

Public, privacy-reviewed source-control repository for the interactive campus model of Help Organization Pro Education (HOPE) and its partner school in Ngarama, Gatsibo District, Rwanda.

**Live model:** https://hope-nyo-campus-3d.cyrilrhyner.chatgpt.site/

## Project
- Existing school: approximately 150 children.
- Planned extension: three additional classrooms, currently designed for 138 pupil places (46 per classroom); the broader fundraising objective is up to 150 additional children.
- HOPE covers administrative costs privately, so 100% of donations support project work.

## Status
The `site/` folder is based on the reviewed export of **Site version 308**, published on 29 November 2026, with selected rendering and simulation improvements from later versions backported on 4–8 December. It is not a complete mirror of the live Site, which is version 334 at the time of this update. The V308 source commit is `602e1ee1ba6a76a0cb4ab203e5d30dcc2f870083`. Original photos and project PDFs remain separate. See the [V308 import record](docs/IMPORT_V308.md) and [backport record](docs/BACKPORT_2026-12-04.md) and [RT02 pipe record](docs/BACKPORT_2026-12-05.md), and [sun and rain simulation record](docs/BACKPORT_2026-12-06.md), and [RT01 fieldstone record](docs/BACKPORT_2026-12-07.md) and [ground shadow record](docs/BACKPORT_2026-12-08.md) for scope and checks.

Run `python3 -m http.server 8000 --directory site/dist` from this repository and open `http://localhost:8000` in a browser.

## Structure
- `site/` — V308-based HTML, CSS, JavaScript, model data, source tools, tests and export placeholders, with selected later rendering changes.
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

