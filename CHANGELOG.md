# Changelog

## 2026-12-15 — Shade under the storage roof

- Matched the shade on the west wall and the raised passage to the existing sloping roof. Lightened the sleeve on the RT02 outlet.
- These changes come from verified local work based on Site version 354. See the [public export comparison and exclusions](docs/BACKPORT_2026-12-15.md).

## 2026-12-14 — Veranda shade and airflow arrows

- Shaded the courtyard wall and eight ventilation bands beneath the Block A roof.
- Made the direction of airflow easier to see over desks and floors. See the [comparison and test results](docs/BACKPORT_2026-12-14.md).

## 2026-12-12 — Planting in front of Block A

- Added three taller plants to the existing beds and tested the surrounding walkways.
- Preserved the two public SVG placeholders byte for byte on Windows so the offline export can verify its assets. See the [backport record](docs/BACKPORT_2026-12-12.md).

## 2026-12-09 — Passage colour

- Backported the adjusted colour of the raised passage from Site version 335. The public export retains its existing simplified surface.
- The public repository remains a selective, privacy-reviewed export. See the [backport record](docs/BACKPORT_2026-12-09.md).

## 2026-12-08 — Ground shadows

- Backported the clear-sky ground shadow response from Site version 334. The sun simulation continues to control the direction of shadows.
- This is a selective update to the public V308-based export. See the [backport record](docs/BACKPORT_2026-12-08.md).

## 2026-12-07 — RT01 fieldstone base

- Backported the photo-informed RT01 fieldstone pattern from Site version 326, retaining the tank position and support dimensions. The individual stones and their colours are illustrative.
- This is a selective update to the public, V308-based export; see the [backport record](docs/BACKPORT_2026-12-07.md) for checks and limitations.

## 2026-12-06 — Sun and rain simulations

- Adapted selected live-site sun and rain simulation improvements to the privacy-reviewed V308-based export, including a one-metre reference shadow, solar-noon shortcut, instantaneous overflow rate and a seven-day water-balance table.
- The public repository remains a partial backport; see [the backport record](docs/BACKPORT_2026-12-06.md) for assumptions, checks and excluded material.

## 2026-12-05 — RT02 pipe finish

- Backported the verified darker finish for the existing RT02 collector connection from Site version 322. Pipe geometry, routes and the lighter gutter connection remain unchanged.
- The colour is a visual approximation. The privacy-reviewed V308-based repository remains a partial backport, not a full export of the live site. See [the backport record](docs/BACKPORT_2026-12-05.md).

## 2026-12-04 — Selected rendering improvements

- Backported the existing rooflight, kitchen-wall, garden-tree and storage-wall rendering improvements from Site versions 318–321 to the privacy-reviewed V308 baseline.
- Preserved photo placeholders and neutralised photo-derived material samples. This is a partial backport, not a complete version-321 export; see the [backport record](docs/BACKPORT_2026-12-04.md).

## 2026-11-30 — V308 campus model export

- Updated the GitHub model under `site/` from V83 to V308. The published source commit is `602e1ee1ba6a76a0cb4ab203e5d30dcc2f870083`.
- Kept the original photographs, project PDFs and production configuration outside this export.
- See the [import record](docs/IMPORT_V308.md) for the model checks and export details.

## 2026-11-01 — Privacy-safe V83 source import
- Imported the exact Site V83 source baseline, `56b3fc5627582f82bf0ac3d6555c1e8660d5d6df`, under `site/`.
- Excluded all 255 original raster images (90,133,595 bytes), embedded image content in the old asset manifest, direct private Drive links, production binding and Git history.
- Kept model meshes and lines unchanged; original photographic/reference views use a labelled SVG placeholder.
- Preserved the repository's existing history. No live Site deployment or automatic synchronisation is configured.
- Validation and limitations are recorded in `docs/IMPORT_V83_COMPLETE.md`.

## 2026-11-01 — Repository setup
- Created initial project documentation and version-control guidance.
- Live 3D site source not yet imported or synchronised.
- No changes made to the existing ChatGPT Site.

