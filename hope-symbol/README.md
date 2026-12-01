# HOPE 3D Symbol

A 36-second interactive animation of HOPE’s school on an open book. The book unfolds into a layered map of Rwanda, marks Ngarama, and opens into the school’s construction. Four short demonstrations then show ventilation, moving sunlight, rainwater and school life before the classroom lights come on at dusk.

## Open and explore

Open `index.html` directly in a modern browser. The 1.34 MB file contains the original model, animation, renderers and controls, and works offline. German is the default language. Add `?lang=en`, `?lang=fr` or `?lang=es` for the other supported languages.

The **Ansichten** menu appears as **Explore** in English.

| View | What happens |
| --- | --- |
| Ngarama | A sculpted map rises from the binding. A brass marker locates the town. |
| Assembly | The floor, desks, walls and roof separate. Tap a part to highlight it or use **Select part**. |
| Classrooms | The roof lifts for a quiet view of the interior. |
| Airflow | Cyan traces travel through the model’s window and ventilation openings. **Windows open / Windows closed** changes the hinged glass and door leaves, and the remaining ventilation paths. |
| Sunlight | A gold sun moves over the school. Its position drives the WebGL lighting and shadows. |
| Rainwater | Rain stops at the roof surfaces. Animated runoff follows the roof edges and downpipe into a small illustrated tank. |
| School life | Twelve illustrated pupils walk through the three front classroom doors and gather on the veranda. |
| Dusk | The classroom lights switch on and window grilles cast their patterns across the pages. |
| Play the tour | Start the complete sequence from the beginning. |

Selecting a simulation holds the building at that scene and animates its effects. The playback button pauses and resumes that scene. Dragging to orbit continues the selected simulation. Use **Play the tour** to return to the complete sequence.

Drag the timeline to hold any moment of the tour. Its arrow keys move the playhead, and Home and End go to its ends. Drag the model to orbit, Shift-drag to pan, or use the wheel or a two-finger pinch to zoom. On phones, a horizontal swipe orbits the model and a vertical swipe scrolls the surrounding page. Double-click to reset the view.

The menu supports keyboard navigation and Escape. With reduced motion enabled, the model and selected scenes start still. Press Play to start a scene deliberately. Playback suspends when the embed is outside the viewport or the browser tab is hidden.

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

The four chapters adapt the ventilation, sun, rainwater and pupil-movement ideas in the HOPE campus model. Their timing and visual paths are designed for this miniature logo. The source reviewed for these adaptations was the V308 GitHub export, commit `5df23f84`. [HOPE campus source](https://github.com/cyrilrhyner-swiss/HOPE-NYO-Campus-3D)

The logo’s airflow curves illustrate movement through openings. It displays no calculated CO₂ readings. The sun follows an artistic arc in the logo’s coordinate system. The small tank and its filling sequence illustrate roof drainage. The twelve pupils are an illustrative group and their movement has presentation timing. These scenes provide a visual introduction to the full campus simulations.

The Rwanda outline uses Natural Earth’s public-domain 1:50 million country boundaries. The seven inset terraces above the base are an artistic interpretation. The marker uses GeoNames’ town coordinates for Ngarama, 1.544° S and 30.2425° E. [Natural Earth](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/) · [GeoNames](https://www.geonames.org/202987/ngarama.html)

## Rendering and verification

The file retains the exact original 4,399,940-byte GLB through lossless LZ4 compression. WebGL 2 provides shadow mapping and depth-tested effects. The Canvas 2D fallback uses the same geometry and demonstration paths with simpler lighting.

The revised scenes were inspected in a browser at 640 × 420 and 324 × 220 pixels. Checks included window toggling, chapter selection, pause/resume, the Canvas fallback and reduced-motion behavior. Geometry checks covered the rainfall roof intersections, door/window hinge anchors and pupil routes through the model’s clear aisles. Browser performance depends on the device and renderer.

Browser inspection and the recorded preview used the software renderer. All nine WebGL shader programs also compiled and linked successfully in a native OpenGL ES 3.2 context. Rendering through WebGL 2 in a browser remains unverified in this environment.

## Restore the Git history

The ZIP includes this README, the standalone HTML and a Git bundle containing the original model import and all six animation revisions. From the extracted directory, restore it with the following command.

```sh
git clone -b main HOPE-3D-Symbol.bundle hope-symbol
```
