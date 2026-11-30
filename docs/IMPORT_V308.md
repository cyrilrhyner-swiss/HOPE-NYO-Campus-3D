# HOPE Campus 3D · V308 GitHub export

The source for this export is the published **HOPE · NYO School Campus 3D**, Site version **308**. Sites recorded the successful production deployment on 29 November 2026. The source repository checkout matched the version's recorded commit `602e1ee1ba6a76a0cb4ab203e5d30dcc2f870083`. The GitHub export was prepared on 30 November 2026 and replaces the V83 snapshot under `site/`. Earlier GitHub commits retain V83.

## Running the model

From the repository root, run `python3 -m http.server 8000 --directory site/dist`. Open `http://localhost:8000` for the interactive model or `http://localhost:8000/?tour=school` for the guided school visit. The live Site and its version history are managed separately.

## Included material

The export includes 823 original source paths, three new placeholder files and the export manifest. It contains the browser application, the CAD model, language files, simulation code, tests, tools and project notes. The file-by-file SHA-256 inventory is in [the export manifest](../site/PRIVACY_EXPORT.json).

The original and exported `dist/assets/hope-model-data.js` share the SHA-256 digest `99cedc9c40e2de9680ffcc2f71bfa8558790048e86d21fd96decca0b35b9d509`.

## Privacy and visible differences

- The source contained 815 raster files totalling 222,362,206 bytes. These include original photos, reduced-size copies and review images. A further SVG contained an embedded reference photo. These files are omitted.
- Photo views show a labelled placeholder. Photo-derived material samples use neutral colours. Photographic alignment and material appearance require the original controlled references.
- The project's four PDF editions are omitted. Document buttons open a local explanation. The URLs retain section page references where relevant.
- Private Drive links, original file identifiers, access metadata and personal photo-source attributions were removed. The production hosting binding and original Site Git history are excluded.

## Verification

All 18 tests in `site/tests/` passed with Node.js 24. Effective checks included language switching, drawing links, daylight, building information, map controls and visual clarity. Additional project checks exercised the guided tour, its camera geometry, airflow, evacuation setup, rain storage, solar calculations, navigation, the simulation integration and a saved photo-camera pose. Checks for photo-related features used the export placeholders.

One additional historical test, `tools/test_population_scenarios.cjs`, also fails on the unmodified V308 source. Its assertion expects an array at `evac.get().agents` and stops before it can verify the population counts. Those counts remain unverified by this test.

The source comparison and privacy scan checked for original media signatures, private Drive identifiers and links, embedded image data, common credential formats and contact information. The earlier `scripts/sanitise_work_export.py` is pinned to the historical V83 export.
