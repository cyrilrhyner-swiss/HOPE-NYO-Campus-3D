# Simulation inspection on small screens — v122

The phone camera dock is now one row of 44px controls: Orbit, Pan, zoom out, zoom in, and Views. Model tools move into the Views menu on small screens; the desktop Tools button remains. Gesture instructions are retained in control titles. This removes the second hint row and the wide stretching menu from the model.

Short landscape layouts from600–1000px reserve separate footprints for the dock and the side sheet. The sheet is280–320px wide; the dock stays entirely to its left at681×468 and844×390. A minimized sheet lets the dock reclaim the normal width. Below600px on short screens, the sheet returns to a bottom layout rather than compressing its controls into a narrow side column. Compact portrait sheets are capped at330px or48dvh, whichever is less; contents remain scrollable.

While a real simulation is active, the redundant floating launcher is hidden because the panel provides All simulations and its minimized state provides Show controls. Stage pills are hidden during inspection and restored when Model tools is enabled. Returning to the simulation chooser, closing the simulation, or leaving Sun and shadow restores the normal stage and launcher through one body class. No simulation calculations, playback, door, window, route or camera state are duplicated.

The camera dock stops keyboard events from reaching the campus shortcuts. The root-owned core focus guard also clears held movement keys when a dock control receives focus. Native menu keyboard behavior is preserved because default events are not prevented.

Validation: `node tools/test_mobile_polish_v122.cjs` executes the real presentation module with the existing DOM fixture. It checks camera action forwarding, Tools without camera changes, keyboard event containment, minimization/restoration, simulation/chooser/Sun transitions, and CSS layout contracts. Existing v121 mobile navigation and compact experience tests pass. Pixel correctness and physical touch feel require separate browser/device review.
