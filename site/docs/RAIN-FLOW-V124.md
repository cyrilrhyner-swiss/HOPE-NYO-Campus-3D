# Rain flow and framing — v124

Rain now opens with a gradual view of the new building, framed in the canvas area left clear by the controls on both desktop and phone. Dragging, pinching or using camera controls cancels that movement. Rain amount changes and replays keep the chosen camera. **View new building** offers an explicit way to return. Reduced-motion preferences use an immediate view change. The Rain camera uses elapsed frame time, so the framing approaches its target in about 3–5 seconds even at low frame rates; movement and other camera transitions retain their existing time limits.

Existing collector animation reads centreline rings from the final visible pipe meshes, after the photo geometry repairs have run. It does not use the earlier pipe evidence coordinates, which no longer matched relocated collectors. Short blue pulses sit on those pipe surfaces and follow their actual elbow vertices.

| Existing connection | Visible geometry used |
| --- | --- |
| Block B → RT-01 | Current eave drop and `R28-RT01-COLLECTOR-ESTIMATED` |
| Former kitchen → RT-02 | Street gutter, short gutter drop, relocated annex collector |
| Block A front roof → RT-02 | Photo-repaired veranda elbow and collector connection, existing tank inlet |
| Block A roof → RT-03 | Current `V50-RT03-ROOF-TO-TANK-COLLECTOR` |

The former-kitchen conceptual duplicate is removed. No new physical pipes, roof geometry, tank positions or catchment areas were introduced. Catchment allocation, the Block A split control, tank storage, consumption and the seven-day calculation are unchanged. The source model remains a visual estimate; animation alignment does not verify actual pipe falls, capacity or site connectivity.

Install with `node tools/patch_rain_v124.cjs` (guarded and idempotent). `tools/test_rain_routes_v124.cjs` executes the real model and final veranda repair and checks active mesh alignment, six physical joins, pulse centreline alignment, pause, camera cancellation and reduced motion. Existing rain storage, seven-day and clock tests cover unchanged calculations and timing. `tools/test_rain_camera_timing_v124.cjs` compares actual camera ticks at 2 and 60 fps and checks that movement timing stays capped. `tools/test_rain_framing_v124.cjs` also exercises the actual focus helper against desktop and phone control-panel layouts. These Node tests do not establish GPU rendering or mobile layout correctness; the integrated build also needs browser review.
