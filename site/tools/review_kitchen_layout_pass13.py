"""Reproduce pass13's bounded source/door-identity review; never edits the app."""
from pathlib import Path
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[1]
prior = json.loads((ROOT / "tools/pass10_kitchen_identity_review.json").read_text())
html = (ROOT / "dist/index.html").read_text()
calibration = json.loads(re.search(
    r'<script id="hopePhotoCalibrationData" type="application/json">([\s\S]*?)</script>', html
).group(1))
records = {row["photoKey"]: row for row in calibration["views"]}
keys = ["wa27_0020", "wa27_0021", "wa27_0022", "wa27_0023", "wa27_0024",
        "wa27_0026", "wa27_0027", "oct26_kitchen", "oct26_kitchen_cooking",
        "oct26_kitchen_flues"]
sources = {}
for key in keys:
    item = prior["sourceFilesAndExactRawRecords"][key]
    actual = hashlib.sha256((ROOT / item["asset"]).read_bytes()).hexdigest()
    assert actual == item["sha256"], (key, "source bytes changed")
    assert records[key] == item["originalRecord"], (key, "raw record changed")
    sources[key] = {**item, "actualSha256": actual,
                    "rawRecordEqualsPass10": True}

report = {
    "date": "2026-11-17", "pass": 13,
    "scope": "Kitchen WA22 room identity, bounded near-leaf comparison, and flue wall identity",
    "status": "No independently supported room layout or camera correction established",
    "appChangedByThisReview": False,
    "cameraDefaultsChangedByThisReview": False,
    "sourceBytesChangedByThisReview": False,
    "sourceFilesAndExactRawRecords": sources,
    "preservedConstraints": [
        "Existing kitchen outer footprint and all explicit user moves remain fixed.",
        "The user-confirmed east/garden outer face retains two windows and no new outer door.",
        "The strong WA22-to-cooking brick match identifies a source wall face, not its absolute modeled orientation or equipment position.",
        "Existing kitchen/food-storage function does not establish a particular partition position or door layout.",
        "No partition, rear opening, rotated vessel layout, or flue route was added on plausibility alone."
    ],
    "confirmedSourceEvidence": {
        "sameCookingWall": {
            "basis": "Pass10 strict mutual SIFT/CLAHE source-to-source wall matches",
            "uniquePoints": 14, "homographyInliers": 14,
            "medianReprojectionPixelsAtAnalysisResolution": 1.106,
            "proof": "docs/qa/pass10-kitchen-brick-correspondences.jpg",
            "limit": "No global X/Z plane, absolute vessel location, threshold identity, or far-door wall identity follows from this source identity."
        },
        "wa22FarLeaf": "Solid blue, middle rail, mint frame; distinct construction from the near barred upper-panel leaf.",
        "wa22Room": "Continuous brick wall above two vessels on image-left; far wall has solid door and an adjoining dark opening partly obscured on image-right.",
        "exterior20And27": "Garden side windows are visible; vegetation and the viewing angle do not reveal a partition or identify the far interior solid door.",
        "exterior24": "Ventilated brick wall and narrow fenced passage; no interior partition return, far solid door, or unique flue pair is exposed."
    },
    "boundedNearLeafComparison": {
        "requestedByParent": "One bounded check against front double leaves in WA21 and west-side entry in WA23",
        "wa22": {
            "visible": [
                "Blue steel leaf with upper barred/glazed region and solid lower panel.",
                "Brown glazing trim and upper/lower crossbars.",
                "Inside silver lever/free-edge hardware near the left visible edge."
            ],
            "notVisible": [
                "Hinge-side edge and hinge hardware are beyond the right image crop.",
                "The full upper bar field and full leaf width are outside the right crop."
            ],
            "barCount": "Cannot establish a complete count from this cropped oblique leaf."
        },
        "wa21FrontDouble": {
            "visible": [
                "Four slender internal vertical bars per upper panel, upper/lower crossbars, solid lower panels and brown glazing trim.",
                "Brass/yellow handle on the nearer outward leaf.",
                "The recessed right leaf is seen obliquely; its handle-height region is substantially obscured by children and the canopy post."
            ],
            "identityResult": "General construction is compatible with WA22, but no complete bar count, same-face hardware, hinge or unique paint-chip correspondence proves which front leaf, if either, is shown in WA22.",
            "priorStrictBlueLeafMatches": 4,
            "acceptedIdentityHomography": False,
            "existingDetailImage": "docs/qa/pass10-kitchen21-door-crop.jpg"
        },
        "wa23WestSide": {
            "visible": "Mint-framed blue-jamb open aperture with very dark interior and narrow lit background feature.",
            "identityResult": "No readable leaf face, full upper bar field, handle or hinge is exposed to compare with WA22. The aperture alone does not identify the leaf."
        },
        "conclusion": "Entrance identity remains ambiguous; neither a matched hinge/handle nor a unique surface mark resolves it."
    },
    "competingLayouts": [
        {
            "name": "West entrance with internal storage partition",
            "interpretation": "If WA22's near leaf belongs to the west-side entry and its left cooking wall is the modeled north face, the far solid door can be on a cross-room internal partition rather than the east outer wall.",
            "sourceCompatibility": "This interpretation preserves the two east outer windows and is compatible with the named kitchen/food-storage use.",
            "unprovenDependencies": [
                "Near leaf has not been identified as the west-side leaf.",
                "No second source shows the partition return, connects its door to a storage space, or fixes its distance from the threshold.",
                "The current vessel-wall location is provisional; transferring the old cooking camera to it inherits that approximation."
            ],
            "metricDiagnosticOnly": "Shifting the inherited pass10 wall-transfer about 4.5 m west could place that camera near the west threshold, while a far partition near X=-4.5 m would preserve the outer east windows. This is a fit-conditioned hypothesis, not independent evidence or a proposed set-out.",
            "safeToAuthor": False
        },
        {
            "name": "Front double-entry view toward rear",
            "interpretation": "If WA22's near leaf belongs to the inward member of the front double entry, the photograph looks toward the rear; the left cooking wall would be a side face and the far door need not be on the east window wall.",
            "sourceCompatibility": "General leaf construction is compatible and does not require an east outer door.",
            "unprovenDependencies": [
                "Front leaf identity is not uniquely established.",
                "The far solid door has not been matched to an exterior rear opening or an interior partition.",
                "This interpretation would require changing provisional interior equipment orientation and placement, with no independent global registration."
            ],
            "safeToAuthor": False
        }
    ],
    "flueReview": {
        "report": "tools/pass13_flue_wall_review.json",
        "finding": "No compared source uniquely matches the paired pipe/hatch/brickwork to a global kitchen face.",
        "possibleInterpretation": "Lower wall entry, low black hatch and bare/damp earth are compatible with an exterior service/firebox face, but do not identify that face.",
        "safeToAuthorRoute": False
    },
    "candidatePoses": [],
    "whyNoNewPose": "The unresolved entrance and far-wall identities are independent architectural holdouts. Reusing the old planar fit or moving a provisional wall would only fit one hypothesis.",
    "qualityCountChange": 0,
    "decision": "Keep WA22 and flues at needs_work. Preserve existing cameras, geometry, exterior constraints, source bytes and raw calibration records. No bounded interior repair is independently supported by the available photographs.",
    "reproducibility": "python tools/review_kitchen_layout_pass13.py verifies ten source hashes and exact raw records, then writes only this evidence report. Visual judgments use the exact listed originals and the existing WA21 detail and wall correspondence images."
}
target = ROOT / "tools/pass13_kitchen_layout_review.json"
target.write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps({"report": str(target.relative_to(ROOT)), "verifiedSourceHashes": len(sources),
                  "exactRawRecordsPreserved": len(sources), "appChanged": False,
                  "cameraCandidates": 0, "qualityCountChange": 0}))
