# HOPE low-bandwidth entry and offline mode · 2 December 2026

## Goal
A meaningful HOPE campus overview over unstable 2G/3G connections, with a small cached fallback for later offline access. **The complete 3D model is not offline-enabled.**

## Pages
- `site/dist/start.html`: fast mode chooser. When the Network Information API reports `slow-2g`, `2g`, `3g`, or `saveData`, redirects before loading heavy content to `lite.html`. Browser support for connection detection varies.
- `site/dist/lite.html`: self-contained roughly 20 kB UTF-8 HTML with inline CSS, accessible conceptual SVG, EN/DE/FR/ES switching, three proposal facts, visitor-selectable link to full 3D, donor link, print/PDF option and offline status.
- `site/dist/lite-sw.js`: HTTPS service worker that precaches **only** the two small HTML pages. Offline navigation failures fall back to the low-data page; model/photo assets remain network-only.
- `site/dist/project.html` and `site/dist/assets/hope-simple-viewer-v134.js`: entry links (the latter from More options). The existing 3D quality selector already offers a Fast mode but cannot avoid the initial model download.
- `site/tests/low-bandwidth.test.cjs`: source regression checks and offline cache restrictions.

## Safeguards
1. The schematic is **not to scale and does not represent surveyed physical positions**. It avoids photographs or identifiable children.
2. The expansion is described as *proposed* with approvals pending. Current design = three classrooms × 46 places = 138 additional places.
3. No font downloads, CDNs, photos, model assets, third-party scripts, accounts, analytics or uploads are requested by the low-data page.
4. Offline availability requires first opening `lite.html` on HTTPS while connected, service-worker support and retained browser cache. Some browsers or private modes block it; browser storage can be cleared or evicted.
5. A service worker in the site root scope intercepts lightweight navigations only and falls back to the cached lite page if **another** same-origin navigation fails offline. It must never precache the 260+ MB 3D site.

## Known release blocker
The GitHub repo is a **privacy-sanitized export of the published V308 model**. The latest live site is V311, and this isolated branch is NOT deployed. Port the three small new pages and navigation changes to a fresh V311 checkout, verify the hosting service-worker headers/scope, check Android low-speed throttling and offline behavior, then publish a new site version. Do **not** overwrite V311 with this older V308 export.
