# Photo building selection · v120

The checklist classifies photos from source subject metadata before the editable dropdown title. It uses October evidence location/subject/title and the canonical archive record, then explicit Block A/B in the visible title. Generic teacher-room and office labels do not imply Block A. Ambiguous titles naming both blocks retain the user's current choice. Registered A/B photo-key families remain a fallback; no camera or source-photo bytes are changed.

Actual source-catalog regression coverage includes Block B photos `wa27_0006`, `wa27_0007`, `wa27_0009`, `p_0518_0057` and `p_0518_0067`, plus canonical metadata precedence and unknown/ambiguous subjects. Existing photo-checklist persistence, evidence and camera-neutral lifecycle tests remain applicable.

For the unified private backup, the store and `hopePhotoAccuracy` expose `validateObject(raw)` and `replaceObject(raw)`. Validation returns a sanitized copy against the known photo catalog and changes no data; complete replacement replaces the checklist rather than merging it, and the public wrapper re-renders the selected detail. Wrong schema/version/building shape or an oversized object is rejected before state mutation. Existing merge import remains unchanged. Persistent-storage availability is reported through the existing storage status.

Verification: `node tools/test_photo_accuracy.cjs` and `node tools/test_photo_classification_v120.cjs`.
