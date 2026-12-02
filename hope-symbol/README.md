# HOPE 3D Symbol — V9.4

An interactive model of the planned three-classroom extension in Ngarama, Rwanda. The school assembles on an open book. The 20-second opening film passes through ventilation, daylight and rain. Select **Airflow** or **Rain** for a closer look, or open **Simulations** to choose another demonstration.

## Sun, rain and ventilation

**Sun & rooflights** starts with an oblique view of all three rooms. **Roof cutaway** switches the opaque parts of the roof between a ghosted display and their ordinary appearance. Their physical positions still determine where the sun reaches the interior. In a classroom, **Look at rooflight** frames the overhead pane and the desks. **Desk view** restores the closer view. The three openings use the original glass geometry. The light patch moves across desks, floor and walls with the direction of the sun, with soft edges for the frosted glazing.

**Rain** opens the campus water view. RT-01 stands beside the entrance fence at the office end of existing Block B. RT-02 stands beside the former kitchen and storage building. RT-03 stands at the garden end of existing Block A. The tank positions follow the campus model. In the preferred drainage proposal, the extension’s veranda feeds RT-01 and its main roof feeds RT-02. Dashed lines show these proposed connections. Select a tank for its modelled fill level during the example 12 mm storm. The connection routes still require confirmation on site. **Airflow** shows the paths through windows, doors and permanent high-level vents. Operate **Windows** and **Doors** independently to compare all four configurations.

The simulation chooser is available inside a classroom and in the phone interface. Direct links accept `?simulation=sun`, `?simulation=air`, `?simulation=rain`, `?simulation=energy` or `?simulation=people`. Starting sunlight or ventilation indoors keeps the visitor in that room. Rain and solar energy open their campus views. The simulation clock keeps running while the visitor rotates, pans or zooms.

## Step inside a classroom

Tap a glowing window on the front of the school or select a classroom in **Explore**. The camera enters through that room’s door. The three rooms use the desks, boards, windows and rooflights in the original model. Wood finishes and the chalk drawing are presentation details. Tap the chalk drawing or **Back to book** to return. Playback keeps its current state during the trip and while you use the camera. Reduced motion uses an immediate change of viewpoint.

On a phone, the opening view shows the whole school on its book. **Step inside** starts the reveal at a desk, travels back out through the west doorway, and returns to the book. Use `?reveal=classroom` to open that reveal directly or `?mode=explore` to start with the existing full tour.

## Open and explore

Open `index.html` directly in a modern browser. The standalone file works offline and starts with the short film. Narrow phone views start with the book and the tap-to-enter opening. German is the default language. Add `?lang=en`, `?lang=fr` or `?lang=es` for English, French or Spanish. Use `?lang=en&mode=explore` to open the full tour directly. In the viewer, **Short film** and **Full tour · 42 s** switch between the two sequences.

Choose **More campus simulations** in the simulation menu for the full campus tools, including construction, evacuation and the classroom CO₂ model. This action opens the published campus in the same language and requires internet access.

The **Ansichten** menu appears as **Explore** in English. It also contains the pointer-lighting toggle.

| View | What happens |
| --- | --- |
| Ngarama | A sculpted map rises from the binding. Gold and mint light traces follow three Rwanda contours, and small rings expand around the Ngarama marker. |
| Assembly | The floor, desks, walls and roof separate along illuminated guides. Fine corner brackets follow each moving tier. Tap a part to highlight it or use **Select part**. |
| Classrooms | The roof lifts for a quiet view of the interior. |
| Airflow | Cyan traces follow the real window, door and upper vent openings. The window and door controls operate independently. The fixed vents remain open in every configuration. |
| Sunlight | A moving sun projects light through one frosted rooflight per classroom. Its path and the patches inside are synchronized in WebGL2 and Canvas. |
| Solar energy | The campus view shows the photo-informed array on existing Block B. The planned extension has three rooflights. |
| Rainwater | The short film shows rain hitting the new roofs. The selectable campus view puts RT-01, RT-02 and RT-03 in context beside their buildings. |
| School life | Twelve illustrated pupils walk through the three front classroom doors and gather on the veranda. |
| Dusk | The classroom lights switch on and window grilles cast their patterns across the pages. |

The complete tour keeps progressing while you rotate, pan, pinch or zoom the model, including its movement after you release a drag. Selecting a simulation holds the building at that scene while its effects keep animating during camera movement. Only deliberate Pause or timeline/inspection actions stop playback. Use **Full tour · 42 s** to return to the complete sequence.

**Centre the view** restores the camera by the shortest rotation without changing playback. Use `R` or double-click for the same action. Airflow filaments follow changes to the openings. The sun moves across the rooflights and the interior surfaces. Rain droplets strike the roofs. Pupils turn and greet each other on the veranda. A caption names the current chapter, and the menu follows the tour.

The campus solar scene models the two rows of four modules visible on Block B in the campus reference. Their precise placement and electrical ratings require site confirmation. The windows and rooflights of the extension receive daylight directly from the moving sun.

Drag the timeline to hold any moment of the current sequence. Its arrow keys move the playhead, and Home and End go to its ends. Drag the model to orbit, Shift-drag to pan, or use the wheel or a two-finger pinch to zoom. In the website embed, a horizontal swipe orbits the model and a vertical swipe scrolls the surrounding page. The standalone file captures touch orbit in both directions. Double-click or press `R` to centre the view without rewinding. Press Space to pause or resume.

The menu supports keyboard navigation and Escape. With reduced motion enabled, the model and selected scenes start still. Press Play to start a scene deliberately. Playback suspends when the embed is outside the viewport or the browser tab is hidden, and resumes without skipping the hidden interval. A frame contributes at most 250 ms to the animation clock, so a device rendering below four frames per second slows the choreography instead of jumping through a scene. On small screens the timeline sits beside Play along the bottom edge. The Explore control folds down to its icon when the window or part selector needs the extra space.

## Lightweight website version

Build the web edition of the same viewer using Python 3. The standalone `hope-symbol/index.html` remains usable as a single offline file.

```sh
python hope-symbol/build_web.py /tmp/hope-schule
```

Copy the output directory, including its `hope-logo/` subdirectory, to the website’s static assets. The following example uses `/hope-schule/`. Set the iframe language to match the page. Use `--entry name.html` if the host expects a specific entry filename.

```html
<iframe
  data-hope-logo
  loading="lazy"
  src="/hope-schule/index.html?lang=de&amp;mode=compact"
  title="HOPE – interaktive Schule in Ngarama"
  sandbox="allow-scripts"
  width="480" height="280"
  style="display:block;width:100%;max-width:480px;border:0">
</iframe>
<script defer src="/hope-schule/embed.js"></script>
```

A website header shows a 16.6 kB WebP taken from the original WebGL school. After the header loads and comes into view, a muted five-second film adds 79.8 kB. Visitors can pause the film and open the full school, ventilation or rain directly. The film pauses offscreen and in hidden tabs. Reduced motion, data saving and very slow connections keep the still image until the visitor chooses a view. Direct links such as `?simulation=rain` open the requested simulation.

Opening the interactive viewer requests the rendering code and the losslessly packed school. The campus geometry loads when a visitor selects rainwater or Block B solar. Ordinary rain in the opening film runs on the school geometry. The hashed resource names keep downloaded geometry reusable across languages, simulations and repeated visits where HTTP caching is enabled. A fallback uses the original packed data on browsers without native gzip decoding. The host can give the hashed assets a long immutable cache lifetime and revalidate the HTML entry points and `embed.js`.

The host script opens a larger reader from the website header and restores focus when the reader closes. An iframe used without the host script can display the model in place. The packaged viewer supports the website’s existing `allow-scripts` sandbox setting.

Inside a classroom, **Explore Ngarama** opens the full campus in the selected language. The link uses the same `view=extension` entry point as the campus project overview. It shows the planned three-classroom block and its veranda within the existing school grounds. The full campus requires internet access. In an older embed that blocks new tabs, the viewer offers the same link for copying.

## About the demonstrations

The existing-block footprints, tank positions, solar array and new classroom rooflight geometry were checked against the 2 December 2026 campus viewer (V317) and its reviewed GitHub export. The preferred drainage proposal uses the campus model’s option A. RT-02’s location incorporates the founder’s correction by the former kitchen. [Campus source](../site/dist/index.html) · [Interactive campus](https://hope-nyo-campus-3d.cyrilrhyner.chatgpt.site/?lang=de&view=extension)

The logo illustrates natural air movement, the sun path and water collection. Air speeds, flow rates, water levels and sun timing in the animation serve the presentation. The visualisation supplies no measured CO₂ or electrical output. School life shows an illustrative group of twelve pupils.

The Rwanda outline uses Natural Earth’s public-domain 1:50 million country boundaries. The seven inset terraces above the base are an artistic interpretation. The marker uses GeoNames’ town coordinates for Ngarama, 1.544° S and 30.2425° E. [Natural Earth](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/) · [GeoNames](https://www.geonames.org/202987/ngarama.html)

## V9 changes from V8

- The short film has its own choreography and camera offsets. The full tour runs for 42 seconds. Assembly and classroom inspection use the original geometry.
- The Rwanda map unfolds from the binding and marks Ngarama. An architectural drawing resolves into the materials of the original school, then the film shows air, sunlight and rainfall. At dusk, light reaches the frosted rooflights and spills through the window grilles onto the book. Camera motion and input are independent of playback.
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
python hope-symbol/verify_web.py
```

Both scripts accept `--chromium /path/to/chromium` for an existing Chromium executable. The web check builds a temporary hosted edition, tests the deferred downloads in the same sandbox as the website, and compares rendered frames with the offline studio. The script launches an ephemeral local server for the sandboxed mobile embed tests. It exercises real rendering and asserts mode selection, camera gestures during playback, Pause, recentring, independent window and door states, timeline seeking, reduced motion, offscreen suspension, the document visibility handler and the two loop seams.

The regression checks cover moving daylight in each of the three rooms, the four combinations of door and window states, the opening film’s air and rain effects, tank placement, campus drainage and the location of the solar array.

Each V9.2 classroom was tested through its window and chalkboard in both renderers. The phone checks cover a small embedded poster, expansion into a page-level dialog, a pinch during the classroom journey, and return to the book.

V9 was verified in Chromium using WebGL2 via ANGLE/SwiftShader and with Canvas forced. Both paths were tested with real browser pointer and device-emulated touch input. The 280 × 220 and 324 × 220 sandboxed embeds were checked in all four languages. The zoom test checks that the school remains visible at the farthest camera distance in a 390 × 844 portrait viewport. Firefox was smoke-tested through Canvas, including live rain playback while dragging. Timing and frame-rate observations from this environment apply to its software graphics stack.
