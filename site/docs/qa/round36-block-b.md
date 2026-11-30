# Block B entrance end and RT01 · round 36

The November DXF gives the existing building footprint as 6.85 × 28.50 m and the nominal tank radius as 1.10 m. The October field note reports 1.73 m between the rain tank and the Primary 1 wall, including the walkway, and 0.67 m for the walkway. The note does not identify the specific wall surface or whether the tank endpoint was the shell or its base. The historical engineer’s mono-pitch elevation is an unlabelled design with different openings. Its dimensions have not been assigned to this building.

## Roof, wall and canopy

WA0053 shows the tank-facing end and the long classroom wall from the courtyard. WA0057 sees the same end from the veranda. WA0067, available as the registered original for photo `b`, is a third genuine exposure. The office-side high eave, opposing low eave, two masonry panels, recessed veranda and separate lower canopy are identifiable. October’s `oct26_b_tank` independently shows the courtyard corner, collector and tank on its fieldstone base.

The digital main roof spans 7.75 m, and its upper edges sit at model levels 4.46 m on the veranda side and 3.60 m on the courtyard side. The 0.86 m fall gives a 6.3° pitch. The roof projects 0.45 m beyond either side wall. At the veranda the lower canopy projects 3.40 m from the outside wall and starts 3.49 m back from the tank-end wall. Its inner and outer upper edges are at levels 3.19 and 2.91 m. These are model estimates.

For a check independent of the camera presets, lines were traced through the skirt, both beam edges, underside of the roof at the wall, and opposing pier edges in each full 2560 × 1182 photo. Rectifying each pier with the vertical vanishing point and expressing heights above the skirt in units of skirt-to-beam-top height gave these approximate ratios. The results measure image proportions; they do not give surveyed heights.

| Source | Veranda-side wall head | Courtyard-side wall head | Mint beam thickness |
| --- | ---: | ---: | ---: |
| WA0053 | 1.81 | 1.52 | 0.11–0.12 |
| WA0057 | 1.77 | 1.53 | 0.12 |

Both views establish the direction of roof fall. The beam on the end was too narrow at 0.071 of the reference height. Its revised model depth is 0.29 m, or 0.115 of that height, and the painted band turns along the courtyard side above the windows. Nine centimetres of exposed wall between the old beam end and the corner pier have been covered. The projecting mint finish and dark skirt now join both faces to the first side pier. The higher roof levels and overall masonry width were retained.

## Tank position

The previous model put the nearest edge of the top cap 2.82 m from the outside masonry face. The new model interprets the field measurement as the perpendicular distance from this face to the near edge of the top cap. The centre moves 1.09 m toward the building. Its offset along the wall remains 3.14 m from the veranda-side outside corner. The clearance from the masonry face to the cap is 1.73 m and to the outermost tank rib approximately 2.11 m. A new field measurement can refine which two surfaces define the reported 1.73 m.

Three placements were compared using WA0053, WA0057 and WA0067. Structural controls comprised both visible end roof tips and both wall corners, the exposed canopy corners in the two veranda views, and a pair of fixed door jambs on the courtyard view. The camera was fitted separately in each exposure. The comparison used the actual rounded tank-shell silhouette, excluding its hidden left edge in the cropped WA0053 view. The image marks and archived WA0067 registration follow the source records in `tools/review_rt01_53_fit_pass12.py`, `tools/review_b_end_fit_pass10.py` and `tools/pass10_b_duplicate_source_review.json`.

| Position, with the same offset along the wall | Combined RMS in the original 2560 px-wide photographs |
| --- | ---: |
| Previous centre | 43.9 px |
| 1.73 m to cap | 43.0 px |
| Midway between cap and rib interpretations | 43.5 px |
| 1.73 m to outer rib | 46.0 px |

The pictures alone provide a weak distinction. Both veranda views favour the cap interpretation. WA0053 slightly favours an intermediate position. Freeing the along-wall coordinate gave inconsistent solutions across subsets of images, so the DXF offset was retained.

## Photo comparisons and checks

The camera stations for WA0053 and WA0067 were preserved. Adjusting their viewing direction and lens reduced mean absolute tank-edge error from 65 to 29 px in WA0053 and from 103 to 26 px in the registered WA0067 original. The centre pier was withheld from the camera fit. Its skirt and beam intersections also improved in both views. The high roof tip, canopy and steps still diverge in WA0067, which remains provisional. WA0057 continues to frame the whole tank on the right. October’s comparison retains the tank on the left of the courtyard corner. Both remain useful at their existing stations.

The end-frame regression checks the beam ratio, continuous end and side faces, dark foot, roof-head termination and clearance at the window. The camera tests exercise actual photo loading, the two held-out pier landmarks and personal saves. The rain-route and tank-profile checks exercise the same geometry used by the visualisation.
