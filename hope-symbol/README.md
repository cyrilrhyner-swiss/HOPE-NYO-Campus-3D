# HOPE 3D Symbol — V8

A 42-second interactive animation of HOPE’s school on an open book. The book unfolds into a layered map of Rwanda, marks Ngarama, and opens into the school’s construction. Five short demonstrations then show ventilation, moving sunlight, solar energy, rainwater and school life before the classroom lights come on at dusk.

## Open and explore

Open `index.html` directly in a modern browser. The 1.37 MB file contains the original model, animation, renderers and controls, and works offline. German is the default language. Add `?lang=en`, `?lang=fr` or `?lang=es` for the other supported languages.

The **Ansichten** menu appears as **Explore** in English.

| View | What happens |
| --- | --- |
| Ngarama | A sculpted map rises from the binding. Gold and mint light traces follow three Rwanda contours, and small rings expand around the Ngarama marker. |
| Assembly | The floor, desks, walls and roof separate along illuminated guides. Fine corner brackets follow each moving tier. Tap a part to highlight it or use **Select part**. |
| Classrooms | The roof lifts for a quiet view of the interior. |
| Airflow | Cyan traces travel through the model’s window and ventilation openings. **Windows open / Windows closed** changes the hinged glass and door leaves, and the remaining ventilation paths. |
| Sunlight | A gold sun moves over the school. Its position drives the WebGL lighting and shadows. |
| Solar energy | Four illustrated blue panels collect light. Energy packets travel from the roof towards the three classrooms, whose lights rise as the packets arrive. |
| Rainwater | Rain stops at the roof surfaces. Animated runoff follows the roof edges and downpipe into a small illustrated tank. |
| School life | Twelve illustrated pupils walk through the three front classroom doors and gather on the veranda. |
| Dusk | The classroom lights switch on and window grilles cast their patterns across the pages. |
| Play the tour | Start the complete sequence from the beginning. |

The complete tour keeps progressing while you rotate, pan, pinch or zoom the model, including its movement after you release a drag. Selecting a simulation holds the building at that scene while its effects keep animating during camera movement. Only deliberate Pause or timeline/inspection actions stop playback. Use **Play the tour** to return to the complete sequence.

**Centre the view** restores the camera by the shortest rotation without changing the selected scene, simulation time, window state or playback. The same action is available through `R` and double-click. Airflow has moving twin filaments and tapered bright tails; sunlight adds a compact corona and roof glints; rain creates roof-plane impact rings, runoff trails, downpipe packets and tank ripples. Pupils turn and greet each other after arriving. Jade and blue reflections move across the finished book and roof surfaces throughout the tour and while a selected simulation plays. A small caption names the current chapter, and the menu highlights it as the tour progresses.

The solar chapter uses a six-second repeating sequence. Cyan charge sweeps cross four panel cell grids, then bright packets follow an exterior feed towards the classrooms. Each room warms as its packet arrives. A slightly darker setting makes the energy-to-light sequence visible while retaining the school’s architectural detail.

Drag the timeline to hold any moment of the tour. Its arrow keys move the playhead, and Home and End go to its ends. Drag the model to orbit, Shift-drag to pan, or use the wheel or a two-finger pinch to zoom. In the website embed, a horizontal swipe orbits the model and a vertical swipe scrolls the surrounding page. The standalone file captures touch orbit in both directions. Double-click or press `R` to centre the view without rewinding. Press Space to pause or resume.

The menu supports keyboard navigation and Escape. With reduced motion enabled, the model and selected scenes start still. Press Play to start a scene deliberately. Playback suspends when the embed is outside the viewport or the browser tab is hidden, and resumes without skipping the hidden interval. A frame contributes at most 250 ms to the animation clock, so a device rendering below four frames per second slows the choreography instead of jumping through a scene. Small embeds below 301 pixels place the timeline on its own row.

## Embed on hopeducation.org

Place `index.html` among the website’s static assets, for example at `/media/hope-symbol.html`, and use it in the logo iframe inside `#project-info`. The container determines the embed dimensions. Pass the website’s current language in the URL.

```html
<iframe
  src="/media/hope-symbol.html?lang=en"
  title="HOPE – interactive school and book"
  sandbox="allow-scripts"
  style="display:block;width:100%;height:100%;border:0">
</iframe>
```

## About the demonstrations

The five chapters adapt the ventilation, sun, solar-energy, rainwater and pupil-movement ideas in the HOPE campus model. Their timing and visual paths are designed for this miniature logo. The source reviewed for these adaptations was the V308 GitHub export, commit `5df23f84`. [HOPE campus source](https://github.com/cyrilrhyner-swiss/HOPE-NYO-Campus-3D)

The logo’s airflow curves illustrate movement through openings. It displays no calculated CO₂ readings. The sun follows an artistic arc in the logo’s coordinate system. The four solar panels, their placement, the electrical route and the classroom-light sequence are illustrative; they do not represent a final installation layout, wiring design or predicted energy output. The panels follow the existing roof surface and remain clear of the three rooflights. The small tank and its filling sequence illustrate roof drainage. The twelve pupils are an illustrative group and their movement has presentation timing. These scenes provide a visual introduction to the full campus simulations.

The Rwanda outline uses Natural Earth’s public-domain 1:50 million country boundaries. The seven inset terraces above the base are an artistic interpretation. The marker uses GeoNames’ town coordinates for Ngarama, 1.544° S and 30.2425° E. [Natural Earth](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/) · [GeoNames](https://www.geonames.org/202987/ngarama.html)

## Rendering and verification

The file retains the exact original 4,399,940-byte GLB through lossless LZ4 compression. WebGL 2 provides shadow mapping and depth-tested effects. The Canvas 2D fallback uses the same geometry and demonstration paths with simpler lighting.

V8 was inspected in a browser at 640 × 420 and 324 × 220 pixels. The solar panels, framing, Rwanda contour lighting and assembly guides were reviewed. An actual mouse drag advanced the selected energy scene by 1.75 seconds while the camera moved; a further drag after explicit Pause advanced its effect clock by zero seconds. Centre the view preserved the selected scene and paused state. The compact French menu accommodates the solar label and keeps the longer list scrollable. Earlier V7 checks also cover the retained 280 × 220 layout, tour and airflow playback during dragging, window toggling and localized controls.

Nineteen timing and choreography checks exercise the real motion and input functions, including wheel and repeated key input, pinch/pan, inertia, all five simulations, Pause/resume, timeline inspection, reduced-motion opt-in, visibility restoration, energy-packet/light synchronization and the 42-second loop seam. The combined choreography and signature effects were sampled across 1,681 tour frames. Solar geometry checks cover 721 states, with all four panels on the roof, clear of rooflights and inside the default 324 × 220 framing. The new contour effects add at most 148 strokes per frame; assembly adds at most 80, and solar at most 244. The original pupil foot routes and door/window hinge geometry are retained. Browser performance depends on the device and renderer.

Browser inspection used the software renderer. The original embedded model and all 17 shader strings are byte-for-byte unchanged from V7. All nine WebGL shader programs compiled and linked successfully in a native OpenGL ES 3.2 context during V7 verification. Rendering through WebGL 2 in a browser remains unverified in this environment.

## Restore the Git history

The ZIP includes this README, the standalone HTML and a Git bundle containing the original model import and all eight animation revisions. From the extracted directory, restore it with the following command.

```sh
git clone -b main HOPE-3D-Symbol.bundle hope-symbol
```
