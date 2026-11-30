# Simulation navigation v121

The original two-pointer handler calculated only distance, then returned. Moving two fingers together could not pan the model. It also kept the drag origin from whichever finger most recently touched the screen. The simulation scene bridges stop navigation on an explicit open, close, or camera selection; they do not stop it on each simulation frame.

The guarded core patch now uses the two-pointer centroid for screen-plane pan and distance for zoom. One finger still rotates, with an explicit Pan option for one-finger movement. Releasing a finger rebases the gesture, and cancelled, held, dragged, and multi-touch gestures cannot change the orbit pivot. A short stationary click retains the existing pivot behavior. Desktop right/middle/shift drag and wheel zoom remain available.

`window.hopeSimulationView` exposes camera-only Orbit/Pan, zoom, and Campus/Classroom/Assembly views. It never calls simulation open, reset, or playback methods. The classroom preset follows the selected airflow room when that simulation is open.

The phone view has a small camera strip outside the control panel. **See model** minimizes the panel to a single **Show controls** bar; restoring preserves its current compact/expanded state and results. Quick lighting, airflow, evacuation, and other controls remain in the normal compact sheet. The duplicate legacy Orbit/Pan bar is hidden until **Tools** is enabled.

The compact-sheet hide rule explicitly excludes the restore button. This avoids a CSS specificity conflict caused by an ID selector inside the original `:not(...)` list.

World-label buttons such as **BLOCK B** normally sit above the canvas and receive pointer input. In simulation inspection, they now remain visible but pass pointer input through to the canvas. Enabling **Tools**, or closing simulations, restores their normal selection behavior.

Apply with `node tools/patch_simulation_navigation_v121.cjs dist/index.html`; the transform is guarded and idempotent, including upgrades from its first v121 integration. The source presentation files remain the v118-named sources; the release preparation creates v121 copies.

Validation:

- `node tools/test_simulation_navigation_v121.cjs` executes the actual exported pointer handlers: one-finger orbit and pan, two-finger translation and pinch, finger handover, short-click/hold/drag/cancel pivot behavior, desktop pan and wheel, and camera presets.
- `node tools/test_mobile_navigation_dom_v121.cjs` executes the actual presentation module with the existing DOM fixture: view-action forwarding, mode states, minimization and restoration, retained results, simulation switching, duplicate initialization, and settled observers.
- `node tools/test_simulation_keyboard_v72.cjs` checks actual keyboard handlers and simulation focus boundaries in the full source harness.
- `node tools/test_simulation_label_drag_v121.cjs` is a browser hit-testing regression for visible world labels, canvas drag delivery, and restored label interaction with Tools or outside simulations. It requires a browser-capable runtime.

These Node checks do not claim browser layout, touch-device feel, or GPU rendering coverage. Browser review is recorded separately in the release validation.
