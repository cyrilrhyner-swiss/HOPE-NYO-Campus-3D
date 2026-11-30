# Mobile controls v126

The existing **See model** action hid every playback control. The minimized sheet now retains one Play/Pause button beside Show controls for Evacuation, Airflow, Construction, Living School and Sun & shadow. Rain has Pause/Resume while its native event control is active. Lighting and Support have no artificial playback button.

The small button forwards exactly one click to the original control. It mirrors disabled state, including evacuation comparison, so it cannot bypass the original behavior. It mirrors state changes made elsewhere and reconnects when Rain rebuilds its header. No additional animation clock, calculation, saved state or physics path is introduced. Observers watch the original playback buttons, not the entire rapidly updating simulation tree.

Phone Airflow window and door shortcuts remain on the compact sheet. The speed selector gets a reserved width for **20 min/s** rather than an equally squeezed third of its row. Window/door and Lighting quick-action buttons have a minimum 44 px touch height.

Compact Lighting reserves its first screen for day/night, lights and door controls. The optional Keep settings when leaving preference and its description remain available under expanded **Controls**, preventing them from pushing the door actions further down the compact sheet.

Source: `hope-simulation-experience-mobile-v118.js` and `.css` remain the maintained sources; copy both to the new versioned release names before updating index references.

Validation:

- `node tools/test_mobile_minimized_playback_v126.cjs`: actual native button forwarding across all six animated simulations, disabled control contract, rebuilt Rain controls, Sun/chooser transition, source-state restoration, compact Airflow window/door handlers, observer settling and CSS visibility/touch contracts.
- `node tools/test_mobile_polish_v122.cjs`: previous camera, mobile navigation, minimized/expanded state, simulation switching, Support/solar and idempotent initialization regressions.
- `node --check dist/assets/hope-simulation-experience-mobile-v118.js`.

These are DOM fixture and source checks. Browser/physical-phone appearance must be reviewed separately by the integrating agent.
