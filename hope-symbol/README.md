# HOPE 3D Symbol — V9.3

An interactive school-on-a-book logo for Help Organization Pro Education. The 14-second opening film brings Ngarama onto the book, assembles the school and follows the scene from sunlight to lit classrooms. Use **Simulations** for rainwater, ventilation, sunlight, solar energy and school life. **Explore** opens the 42-second tour and the individual architectural views.

## Sun, rain and ventilation

**Sun & rooflights** starts with an oblique view of all three rooms. **Roof cutaway** switches the opaque parts of the roof between a ghosted display and their ordinary appearance. Their physical positions still determine where the sun reaches the interior. In a classroom, **Look at rooflight** frames the overhead pane and the desks. **Desk view** restores the closer view. The three openings use the original glass geometry. The light patch moves across desks, floor and walls with the direction of the sun, with soft edges for the frosted glazing.

**Rainwater tank** frames the ribbed tank on the east side. Water follows the main roof and veranda canopy to their respective eaves and drainpipes. A sight glass shows the water level rising. The tank is an illustrative accessory attached to the veranda. **Airflow** shows separate paths through the windows, doors and permanent high-level vents. Operate **Windows** and **Doors** independently to compare all four configurations.

The same simulation chooser is available inside the rooms and on the small phone header. Direct links use `?simulation=sun`, `air`, `rain`, `energy` or `people` as the simulation parameter. Starting sun or ventilation from inside a room keeps the visitor in that room. Rainwater opens on the tank outside. Playback continues as the visitor rotates, pans or zooms.

## Step inside a classroom

Tap a glowing window on the front of the school or select a classroom in **Explore**. The camera enters through that room’s door. The three rooms use the desks, boards, windows and rooflights in the original model. Wood finishes and the chalk drawing are presentation details. Tap the chalk drawing or **Back to book** to return. Playback keeps its current state during the trip and while you use the camera. Reduced motion uses an immediate change of viewpoint.

On a phone, the opening view shows the whole school on its book. **Step inside** starts the reveal at a desk, travels back out through the west doorway, and returns to the book. Use `?reveal=classroom` to open that reveal directly or `?mode=explore` to start with the existing full tour.

## Open and explore

Open `index.html` directly in a modern browser. The standalone file works offline and starts with the short film. Narrow phone views start with the book and the tap-to-enter opening. German is the default language. Add `?lang=en`, `?lang=fr` or `?lang=es` for English, French or Spanish. Use `?lang=en&mode=explore` to open the full tour directly. In the viewer, **Short film** and **Full tour · 42 s** switch between the two sequences.

The **Ansichten** menu appears as **Explore** in English. It also contains the pointer-lighting toggle.

| View | What happens |
| --- | --- |
| Ngarama | A sculpted map rises from the binding. Gold and mint light traces follow three Rwanda contours, and small rings expand around the Ngarama marker. |
| Assembly | The floor, desks, walls and roof separate along illuminated guides. Fine corner brackets follow each moving tier. Tap a part to highlight it or use **Select part**. |
| Classrooms | The roof lifts for a quiet view of the interior. |
| Airflow | Cyan traces follow the real window, door and upper vent openings. The window and door controls operate independently. The fixed vents remain open in every configuration. |
| Sunlight | A moving sun projects light through one frosted rooflight per classroom. Its path and the patches inside are synchronized in WebGL2 and Canvas. |
| Solar energy | Four illustrated blue panels collect light. Energy packets travel from the roof towards the three classrooms, whose lights rise as the packets arrive. |
| Rainwater | Rain stops at the roof surfaces. Runoff follows the two roof slopes into gutters and downpipes at opposite eaves, filling a ribbed tank with a visible level gauge. |
| School life | Twelve illustrated pupils walk through the three front classroom doors and gather on the veranda. |
| Dusk | The classroom lights switch on and window grilles cast their patterns across the pages. |

The complete tour keeps progressing while you rotate, pan, pinch or zoom the model, including its movement after you release a drag. Selecting a simulation holds the building at that scene while its effects keep animating during camera movement. Only deliberate Pause or timeline/inspection actions stop playback. Use **Full tour · 42 s** to return to the complete sequence.

**Centre the view** restores the camera by the shortest rotation without changing the selected scene, simulation time, window state or playback. The same action is available through `R` and double-click. Airflow has moving twin filaments and tapered bright tails; sunlight crosses the rooflights and interior surfaces; rain creates roof-plane impact rings, runoff trails, downpipe packets and tank ripples. Pupils turn and greet each other after arriving. Jade and blue reflections move across the finished book and roof surfaces throughout the tour and while a selected simulation plays. A small caption names the current chapter, and the menu highlights it as the tour progresses.

The solar chapter uses a six-second repeating sequence. Cyan charge sweeps cross four panel cell grids, then bright packets follow an exterior feed towards the classrooms. Each room warms as its packet arrives. A slightly darker setting makes the energy-to-light sequence visible while retaining the school’s architectural detail.

Drag the timeline to hold any moment of the current sequence. Its arrow keys move the playhead, and Home and End go to its ends. Drag the model to orbit, Shift-drag to pan, or use the wheel or a two-finger pinch to zoom. In the website embed, a horizontal swipe orbits the model and a vertical swipe scrolls the surrounding page. The standalone file captures touch orbit in both directions. Double-click or press `R` to centre the view without rewinding. Press Space to pause or resume.

The menu supports keyboard navigation and Escape. With reduced motion enabled, the model and selected scenes start still. Press Play to start a scene deliberately. Playback suspends when the embed is outside the viewport or the browser tab is hidden, and resumes without skipping the hidden interval. A frame contributes at most 250 ms to the animation clock, so a device rendering below four frames per second slows the choreography instead of jumping through a scene. On small screens the timeline sits beside Play along the bottom edge. The Explore control folds down to its icon when the window or part selector needs the extra space.

## Embed on hopeducation.org

Place `index.html` and `embed.js` among the website’s static assets. The example names them `/media/hope-symbol.html` and `/media/hope-logo-embed.js`. Pass the website’s current language in the iframe URL. The host script opens a large, dismissible viewer from a narrow header. Closing the viewer restores focus to the original book. A page that embeds only the HTML can still show the reveal in the available frame.

```html
<iframe
  data-hope-logo
  src="/media/hope-symbol.html?lang=en&amp;mode=compact"
  title="HOPE – interactive school and book"
  sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
  style="display:block;width:100%;height:100%;border:0">
</iframe>
<script defer src="/media/hope-logo-embed.js"></script>
```

Inside a classroom, **Explore Ngarama** opens the full campus in the selected language. The link uses the same `view=extension` entry point as the campus project overview. It shows the planned three-classroom block and its veranda within the existing school grounds. The full campus requires internet access. In an older embed that blocks new tabs, the viewer offers the same link for copying.

## About the demonstrations

The five chapters adapt the ventilation, sun, solar-energy, rainwater and pupil-movement ideas in the HOPE campus model. Their timing and visual paths are designed for this miniature logo. The source reviewed for these adaptations was the V308 GitHub export, commit `5df23f84`. [HOPE campus source](https://github.com/cyrilrhyner-swiss/HOPE-NYO-Campus-3D)

The logo’s airflow curves illustrate movement through openings. It displays no calculated CO₂ readings. The sun follows an artistic arc in the logo’s coordinate system. The four solar panels, their placement, the electrical route and the classroom-light sequence are illustrative; they do not represent a final installation layout, wiring design or predicted energy output. The panels follow the existing roof surface and remain clear of the three rooflights. The small tank and its filling sequence illustrate roof drainage. The twelve pupils are an illustrative group and their movement has presentation timing. These scenes provide a visual introduction to the full campus simulations.

The Rwanda outline uses Natural Earth’s public-domain 1:50 million country boundaries. The seven inset terraces above the base are an artistic interpretation. The marker uses GeoNames’ town coordinates for Ngarama, 1.544° S and 30.2425° E. [Natural Earth](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/) · [GeoNames](https://www.geonames.org/202987/ngarama.html)

## V9 changes from V8

- The short film has its own choreography, camera offsets and 14-second playhead. The original 42-second tour has its own timing. Assembly, classroom inspection and the five individual simulations retain their measured model references and existing paths.
- During the short film the Rwanda map unfolds from a hinge on the book’s left page. A pulse marks Ngarama before the map folds back into the paper. The assembly briefly becomes an architectural drawing of the original mesh. A narrow sweep travels from west to east, restoring the materials across the rooflights, walls and desks before the solar sequence. At dusk the three classrooms light up from west to east. Light reaches their frosted rooflights and spills through the window grilles onto the book. The camera choreography layers over user orbit, pan and zoom. Its clock is independent of camera input.
- WebGL2 rendering uses directional daylight, reflected skylight, softer shadow sampling, less opaque daytime glazing, subtle page grain and stronger contact under the spine. The Canvas fallback keeps its simpler lighting and shares the same choreography and simulation controls.
- The depth pass reuses its shadow map when the assets and key light hold position. Canvas reuses per-mesh projection and raster buffers. High-density touch displays use a 1.2 device pixel ratio cap in WebGL2. During sustained slow frames, WebGL2 temporarily lowers its drawing resolution. A settled, paused view returns to full detail. Use the URL parameter `quality=full` to keep full detail throughout playback. The final embedded HTML remains a single offline file.
- The menu and timeline are available in German, English, French and Spanish. Simulation captions identify the visuals as illustrations. Reduced-motion clients start paused and users can toggle pointer lighting independently.

## Verification

The embedded LZ4 payload is byte-for-byte identical to V8. It decompresses to HOPE’s original 4,399,940-byte GLB. The campus model and homepage assets live separately.

Run the browser regression checks with Python 3 and Playwright.

```sh
python -m pip install playwright
python -m playwright install chromium
python hope-symbol/verify.py
```

Use `--chromium /path/to/chromium` to test with an existing Chromium executable. The script launches an ephemeral local server for the sandboxed mobile embed tests. It exercises real rendering and asserts mode selection, camera gestures during playback, Pause, recentring, independent window and door states, timeline seeking, reduced motion, offscreen suspension, the document visibility handler and the two loop seams.

V9.3 checks compare rendered frames at different sun positions in all three rooms, track the tank sight glass through its fill cycle, and exercise every combination of window and door openings in both rendering engines.

Each V9.2 classroom was tested through its window and chalkboard in both renderers. The phone checks cover a small embedded poster, expansion into a page-level dialog, a pinch during the classroom journey, and return to the book.

V9 was verified in Chromium using WebGL2 via ANGLE/SwiftShader and with Canvas forced. Both paths were tested with real browser pointer and device-emulated touch input. The 280 × 220 and 324 × 220 sandboxed embeds were checked in all four languages. The zoom test checks that the school remains visible at the farthest camera distance in a 390 × 844 portrait viewport. Firefox was smoke-tested through Canvas, including live rain playback while dragging. Timing and frame-rate observations from this environment apply to its software graphics stack.
