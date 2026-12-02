# Current-school simulation geometry

The Current school reference now uses the actual existing model in Evacuation and Living School. It hides the proposed classroom block and omits its walls, desks, shelves and door reservations from route planning. The future building footprint is open ground, with the existing trees retained. Expansion, event and custom population modes retain the proposed building and its furniture; trees faded as construction conflicts remain passable in that planning view, matching ordinary walking mode.

`hopeEvacuationScene.open(scope)`, `setGeometry(scope)` and `setExits(mode, scope)` select current geometry for `existing`, `A` and `B`; `all` and `proposal` select expansion geometry. The scope is selected before collision snapshots and evacuation routes are built. `hopeLivingSchoolScene.open(scenario)` and `setScenario(scenario)` similarly select current geometry only for `current`. Living School switches geometry before rebuilding its graph. Its indexed graph is a snapshot, so an already-created graph is stable when a later scenario is selected.

Closing either simulation restores the complete prior layer state, door positions, navigation mode, camera and Photos state. The change does not edit source plan coordinates or add measured attendance, teachers or tree dimensions; existing model limitations still apply.

## Installation and checks

Run `node tools/install-current-geometry-v121.cjs` once as part of the serialized release preparation. It has guarded scene anchors, is idempotent, and changes no other scene. The source module and active v120 Living School module are kept identical until the release version is bumped.

`node tools/test_current_geometry_v121.cjs` applies the index patch in memory and executes the actual model, scenes and Living School paths in the existing DOM harness. It checks current/expanded visibility, a route crossing the actual unbuilt wall footprint, the same route blocked after expansion, existing conflict-tree preservation, safe population starts/movement, scenario switching and restoration of the prior view and all doors. This is geometry/logic verification without a browser or GPU.

`node tools/test_population_scenarios.cjs` additionally checks the current-school evacuation to assembly for all 150 illustrative children and six teachers, plus expansion/event population separation and saved setting validation.
