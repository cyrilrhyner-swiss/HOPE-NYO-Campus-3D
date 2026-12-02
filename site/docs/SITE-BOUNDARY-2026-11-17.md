# Owner-selected boundary and fence, 17 November 2026

The 10-point reference is copied from the final reviewed DXF after the owner's
uniform enlargement (factor 1.943729766), approximate 4 m left translation and
0.50 m downward translation. Plan coordinates (u,v) map to scene (x,z)=(v,-u).
This is explicitly a visual planning outline, not a surveyed cadastral boundary.
The true source parcel is UPI 5/03/10/01/774, with a documented area of 2114.031 m².

Version 303 retains this DXF as the basis for the overlay. Its street-facing edge
(points 0–2) is straightened and brought closer to the school in plan view. The
west fence is smoothed between the same tie-ins, with the gate and RT01 retained.
The overlay is labelled as a planning reference in all four languages.

`hope-boundary-geometry-v168.js` builds the revised physical perimeter, originally left a
4 m entrance near the previous approach and retains the internal garden fences.
Existing perimeter meshes/lines are retired, not duplicated. A low earth surface
supports the extended perimeter; existing buildings, trees and road are retained.
The existing V46 concrete-pier pair and all four open/closed V48 blue gate
assemblies are relocated together. Gate controls continue to work. Pier size and
fence detail remain photo-informed estimates; the two original pier boxes remain
0.36 × 0.32 × 2.04 m. May 2026 entrance photos support their appearance; the
existing blue gate was based on February 2024 Street View.

`hope-site-boundary-v168.js` shows an optional projected red reference and points
0–9. Every fresh load starts hidden; no browser storage enables it. More contains
the checkbox, overview, entrance view, official lookup and copyable UPI. The
verified official portal is https://landinformation.lands.rw/; no unverified
parcel-specific URL parameters are used. The menu explains the distinction
between this adjusted outline and the official cadastral boundary.

Validation: `node tools/test_boundary_v168.cjs` executes actual core geometry,
checks all ten DXF points, perimeter coverage minus the entrance, reused piers,
retired old fences, moved gate pivots, open/closed gate walking and default-off UI.
Browser preview verified the default-off checkbox, toggle/overview and UPI copy.
The browser blocked the last reload after the gate relocation; the final gate
relocation and both gate states passed the geometry validation.

## Garden opening and gate review

The October garden overview resolves diamond mesh at the blue posts on either side of the pedestrian opening. The four nearby bays now have chain-link modeled along the retained post axes. Walk uses the same physical fence runs as Living School. Model tests exercise both directions through the garden opening and the street gate, and verify that Walk stops at both garden fence runs and the closed street gate.

May photos WA0039, WA0043 and WA0071 share the concrete piers, the woodland-side post and Block B. The dimensions remain estimates.

| Dimension | Estimate and basis | Model treatment |
| --- | --- | --- |
| Clear width between inner pier faces | About 3.5 m. The inner edges were traced at the cap and foot in WA0039 and WA0043 (2560 × 1182). Perspective fits with a visible pier height near 2 m put the clear span near 3.4–3.8 m. | The pier pair, open and closed leaves, fence ends and earth threshold use a 3.5 m opening. The centre and frontage axis follow the adjusted plan. |
| Block B-side pier inner face to nearest outside corner | About 7 m horizontally, with a 6–8 m working range. WA0043 was scaled against the piers and the approximate 4.1 m wall height. The sign obscures part of the wall foot. WA0071 confirms the landmarks from the opposite side; the near bases are cropped. | The existing plan axis comes no closer than 9.4 m to the corner. The location remains provisional and the UI distinguishes the estimated distance from the distance in the model. |


The existing fence is the alignment reference for the gate, concrete piers and tall timber pole. The photographed concrete surfaces use a unit axis calculated from the live opening. The fence terminates at the outer faces, and both wire render variants meet the attachment straps. The school sign uses the actual first blue post as its tie point. These checks verify the visual model. The photographic estimate of the setback remains distinct from the selected model line.
