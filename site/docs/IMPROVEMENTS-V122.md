# Simulation inspection v122

Baseline: published v121, commit `60674dc6585496935264a0681f5df420b59132e6`. Publication is manual to the same Site and audience. Automatic deployment remains disabled.

## Result

- Phone camera controls use one row of 44px targets. Views includes the model tools. A separate side sheet and camera dock leave the model clear in short landscape layouts; small portrait/short widths retain a scrollable bottom sheet.
- Compact headers keep Sims, Controls and See model on one row, with full accessible names. The chooser/stage/launcher lifecycle, Sun controls, minimization and return remain coherent. Camera controls clear held movement keys and contain shortcut events.
- Lighting exposes View for the selected building. It fits the model into the free canvas pane beside or above the controls using the actual renderer projection, without continuously moving the camera. Door and lighting edits preserve the inspection view. Current design no longer resets the camera or roof.
- Door-side controls sit behind By side. The target selector remains fully readable, lights have short labels, and all actual room-door controls retain their existing physical mappings and immediate effects.
- Shared Lighting views preserve the selected target and the 40 room-door states. The entrance gate, access covers, unknown fields and private records are excluded. Older links keep their previous behavior. Initial-page restoration works before the optional quick-control module loads.
- Campus framing and inspection zoom support the same extended distance, avoiding an inward jump after fitting a large campus to a small pane. Outside simulation inspection, the existing Photos and normal zoom limits remain intact.

## Checks

Focused checks execute the actual mobile module, camera/gesture handlers, Lighting controls, scene matrices and sharing handlers. Renderer projection checks cover block and campus envelopes in 681×468, 390×844 and 844×390 free panes, plus full views and minimization. The model's original geometry is byte-identical; no routing, occupant, ventilation, water or lighting calculation is replaced by this release.

Existing movement/keyboard regressions, 20 ordered simulation handoffs, 20 handoffs with Photos open, shared simulation roundtrips, and portable export checks pass. The portable export retains 41 scripts, 9 stylesheets, the 255 original images and their order; display-only image variants remain online-only.

Browser review at 681×468 CSS pixels checked the actual layout and hit areas: non-overlapping dock/sheet, a single header row, an untruncated building selector, door-side disclosure and changes, camera mode synchronization, minimization/return, and a shared partial-door configuration after a fresh page load. A roof/veranda framing gap found during visual review is included in the final camera envelope checks.

Physical phone touch feel and GPU rendering were not verified. The portrait dimensions above describe projection/DOM regression cases, not a physical-device browser test. Scientific simulation assumptions remain those documented in v121.

## Source

Only the changed mobile, Lighting and sharing assets receive v122 URLs. Earlier released assets remain unchanged. Guarded index installers and the release preparation script are under `tools/`; feature details and focused checks accompany this document. Saved v121 is the rollback point.
