# Photo alignment review — 12 November 2026

Baseline: published Site version 136, commit `5b35287147a963a107731e9d5e3e8fb6b5ca4dde`.
This is a first review of the highest-priority candidates, not a visual certification of all 83 active photographs (39 October and 44 earlier).

## Comparison display defect corrected

The simple viewer's `#view { width:100%!important; height:100%!important }` overrode the photo frame's dimensions. In equal side-by-side mode, the model canvas measured 1363 × 772 px while the reference photo measured 538.5 × 403.875 px. Restricting that rule to non-photo mode restores both frames to 538.5 × 403.875 px. This is a presentation correction, not a camera correction.

## Review queue

Numbers below belong to the **October 2026** folder and should always be accompanied by the stable photo ID.

| Photo | Stable ID | Current finding | Next step |
| --- | --- | --- | --- |
| 21 — Block B teacher room · doorway | `wa27_0009` | Door framing and apparent distance differ: model shows a large left jamb and larger/closer furnishings. Door occlusion noted in older audits is no longer the same issue. | Review camera position, direction and lens together, using doorway and room corners as anchors. Do not reposition furniture to compensate. |
| 38 — Current kitchen · two cooking vessels | `oct26_kitchen_cooking` | Model shows a distant room view; the photograph is a close-up of the vessels against a brick wall. | Confirm the photographed wall/location, then prepare a close-up camera candidate. |
| 39 — Current kitchen · metal exhaust ducts | `oct26_kitchen_flues` | Current model view faces a blue window and brick corner; photograph is a tilted close-up of ducts. Exact photographed wall/connection is unconfirmed. | Obtain the user's location confirmation; separate camera alignment from later missing duct geometry. |
| 16 — Block A · courtyard approach | `oct26_a_oblique` | Roof absent in observed comparison although shipped saved visibility flags all enable roofs. Camera framing still approximate; older fit report is stale for the restored original candidate. | Investigate visibility/local draft/render state before changing the camera. Do not blindly restore the earlier fitted candidate, which was reverted due to obstruction. |

Photos 19 (`wa27_0006`) and 20 (`wa27_0007`) show broadly corresponding room views after correcting the frame sizing. Remaining window, roof structure and furniture differences should be separated from any fine camera adjustment. They are not yet user-approved.

Earlier nursery references `nursery74`, `nursery76`, `nursery78` remain secondary review candidates; they were not visually rechecked in this pass. Photo 3 has a newer dedicated correction; do not act on stale earlier reports. The retired `wa27_0018` camera is not an active-gallery defect and must not be reintroduced.

## Protecting agreed views

No explicit user-approved camera lock currently exists. A saved/reviewed badge is not user approval. Device-local saved views and drafts can differ from the published defaults.

For subsequent alignment changes:

1. Retain a recovery snapshot and original record for the named photo.
2. Adjust one photo's camera only, preserving its stable ID and source-image hash.
3. Show the user a before/after comparison; record their approval against that photo.
4. Publish only the agreed record and verify all other camera records remain unchanged.
5. Keep model-detail changes for the later review stage. Geometry changes may affect visual alignment even when camera values stay unchanged.

Known workflow risks to address separately: `Download angles` currently saves all pending drafts before exporting; timestamp merging can allow newer embedded/imported records to supersede device-local saves. Do not use that export action as a read-only backup. The existing recovery export preserves drafts without promoting them.

This update changes no camera records or model geometry.
