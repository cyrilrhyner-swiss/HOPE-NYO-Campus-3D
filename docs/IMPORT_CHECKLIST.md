# V83 import checklist

- [x] Retrieve exact historical V83 source from Work Git history and document the Site-side source commit.
- [x] Exclude original raster assets, embedded image copies and private-source links; review remaining text and the authored SVG placeholder.
- [x] Place source, model data, safe dependencies and original regression tools under `site/`.
- [x] Verify unchanged model geometry and locally present app dependencies.
- [x] Run source bootstrap, simulation integration and photo-navigation regressions.
- [x] Load the model and photo placeholder in a browser; smoke-check evacuation playback.
- [x] Record baseline provenance and verification limits in `CHANGELOG.md` and `docs/IMPORT_V83_COMPLETE.md`.
- [x] Preserve existing GitHub repository history and private visibility; no live deployment or automatic synchronisation.

Full mobile/manual interaction testing, complete V83 evacuation replay and real-photo alignment remain outside the completed source-import checks. V83 is historical; this import does not mirror the newer live V86 model. Engineering simulations remain conceptual.
