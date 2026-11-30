"""Read-only pass13 kitchen21 support station diagnostic. No camera or app edits.

Keeps the accepted provisional pass11 camera fixed and inverts three manually
observed points on the visible mint wall strip onto the existing wall plane.
This is a bounded native-review proposal, not surveyed geometry.
"""
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

ROOT = Path(__file__).resolve().parent.parent
prior = json.loads((ROOT / 'tools/pass11_kitchen_front_review.json').read_text())
pose = prior['candidate']['pose']
W, H = 1536, 2048
eye = np.array(pose['eye'])
yaw, el = pose['yaw'], pose['el']
sy, cy, se, ce = math.sin(yaw), math.cos(yaw), math.sin(el), math.cos(el)
roll = math.radians(pose['rollDeg'])
c, s = math.cos(roll), math.sin(roll)
right = np.array([cy, 0, -sy])
up = np.array([-sy * se, ce, -cy * se])
forward = np.array([-sy * ce, -se, -cy * ce])
t = math.tan(math.radians(pose['fovDeg']) / 2)


def project(point):
    d = np.array(point) - eye
    depth = d @ forward
    xx, yy = (d @ right) * c - (d @ up) * s, (d @ up) * c + (d @ right) * s
    return np.array([(.5 - xx / (2 * depth * t * W / H)) * W,
                     (.5 - yy / (2 * depth * t)) * H])


def wall_inverse(source_px):
    q = least_squares(lambda xy: project([xy[0], xy[1], 45.09]) - source_px,
                      [-7.68, 2.6], max_nfev=100)
    return {'sourcePx': source_px, 'worldOnExistingWallPlane':
            [float(q.x[0]), float(q.x[1]), 45.09],
            'residualPx': (project([q.x[0], q.x[1], 45.09]) - source_px).tolist()}


marks = [wall_inverse(p) for p in [[306, 810], [310, 882], [312, 947]]]
source_top = np.array([559, 839])  # Retain the pass11 manually marked point.
post_trials = []
for x in [-6.6, -7.68]:
    point = [x, 2.63, 43.98]
    uv = project(point)
    post_trials.append({'stationX': x, 'world': point, 'sourcePx': source_top.tolist(),
                        'projectedPx': uv.tolist(), 'errorPx': (uv-source_top).tolist(),
                        'euclideanErrorPx': float(np.linalg.norm(uv-source_top))})

file = ROOT / prior['source']['sourceFile']
out = {
    'date': '2026-11-17', 'pass': 13,
    'scope': 'Kitchen21 middle support station bounded trial; no new camera fit',
    'appEdits': True,
    'applicationMutationByThisDiagnosticScript': False,
    'source': {'photoKey': 'wa27_0021', 'sourceSize': [W, H],
               'originalRecord': prior['source']['originalRecord'],
               'sourceFile': prior['source']['sourceFile'],
               'actualSha256': hashlib.sha256(file.read_bytes()).hexdigest()},
    'cameraHeldFixed': pose,
    'sourceObservation': {
        'fixedMasonry': 'The red transverse triangle lands on the narrow mint strip between the shutter and paired-door region. Its visible strip above the horizontal band is independent of the movable blue leaf outlines.',
        'pierCenterMarksPx': [[306, 810], [310, 882], [312, 947]],
        'markUncertaintyPx': 5,
        'basis': 'Manual inspection of original1536x2048 and enlarged diagnostic crop; no source edits.',
        'visibleBracketWallUpperApproxPx': [316, 821],
        'visibleBracketWallLowerApproxPx': [309, 880],
        'limits': 'Lower pier continuation is hidden by the open blue leaf/children. Post head and small bracket sections are approximate. No surveyed station is known.'
    },
    'fixedCameraWallInversion': {
        'wallZ': 45.09, 'method': 'Invert each image point to X/Y on the existing front wall plane with the current camera unchanged; this is not an independent camera calibration.',
        'marks': marks,
        'meanStationX': float(np.mean([m['worldOnExistingWallPlane'][0] for m in marks])),
        'upperBracketLanding': wall_inverse([316, 821]),
        'lowerBracketLanding': wall_inverse([309, 880]),
        'limitation': 'Apparent millimetre agreement along one image line does not imply physical precision. Its absolute station depends on the still-provisional camera and facade set-out.'
    },
    'fixedCameraPostComparison': post_trials,
    'proposal': {
        'id': 'middle_support_at_visible_mint_pier',
        'status': 'Post-only trial installed after root authorization and accepted provisionally by root native review; no confirmed dimension or quality promotion',
        'middlePost': {'originalX': -6.6, 'trialX': -7.68, 'deltaX': -1.08,
                       'z': 43.98, 'height': 2.63,
                       'sourceId': 'R28-KITCHEN-VERANDA-POST--6.6'},
        'visibleMintStripOptional': {'status': 'Deferred; not installed', 'centerX': -7.68, 'widthEstimate': .14,
                                     'yRange': [2.36, 2.8], 'zRange': [45.045,45.065],
                                     'limit': 'Thin paint/visible strip overlay on existing solid wall above the band only; no hidden lower or above-wall structural continuation.'},
        'redBracket': 'Do not install a copied flat corner bracket in this numeric station trial. The source upper wall attachment maps nearY2.8 while current flat canopy underside isY2.63. Exact triangle geometry is unresolved; adding it requires a separate defensible native interpretation.',
        'preserve': ['Body footprint and walls', 'All apertures and blue fixed frames',
                     'Canopy and main roof', 'Outer supports', 'All originals',
                     'User-requested3m-west banana move and every planting scale/center'],
        'reviewRequired': 'Root native whole-frame21 at unchanged camera, plus26/27 overall canopy/corner check. Reject if the moved support reads as a new distortion or conflicts with the intact canopy. No automatic status promotion.'
    },
    'implementation': {
        'module': 'dist/assets/hope-photo-kitchen-repair.js',
        'sourceDefinition': 'dist/index.html:9789; tube at X-6.6,Y0..2.63,Z43.98,radius.034',
        'retainedHiddenSource': 'R28-KITCHEN-VERANDA-POST--6.6',
        'replacement': 'HOPE-PHOTO-KITCHEN-VERANDA-MIDDLE-PIER',
        'change': 'Clone raw and translate X by-1.08 only; preserve Y/Z/normals/radius and source rendering properties. Original source remains unchanged and hidden.',
        'metadata': 'Explicit material/building/render-flag whitelist only. Fresh raw/buffer; no copied spatial caches. Source effective material2 preserved explicitly.',
        'notAdded': ['Middle bracket', 'Mint strip', 'Camera change', 'Planting change'],
        'reversal': 'Remove the bounded middle-post block and middlePost record from the external repair module; the original source mesh is retained and will remain visible without that block.',
        'isolationTest': 'tools/test_kitchen_middle_support_pass13.cjs',
        'isolationResult': 'tools/pass13_kitchen_middle_support_check.json',
        'isolationSummary': (json.loads((ROOT / 'tools/pass13_kitchen_middle_support_check.json').read_text())
                             if (ROOT / 'tools/pass13_kitchen_middle_support_check.json').exists() else None)
    },
    'rootNativeReview': {
        'source21': 'Whole-frame before/after accepts the post-only correction as provisional: it moves the support toward the photographed inter-opening pier while the wider mismatch remains.',
        'neighbors26and27': 'Both retain useful approximate framing. Foliage hides the middle station, so these views neither verify nor contradict it.',
        'decision': 'Keep the bounded post-only correction; source21 remains needs_work and counts remain65/80.',
        'evidence': 'Root saved native before/after21 and both neighbor frames; root owns screenshot paths and final visual QA report.'
    },
    'otherSources': {
        'report': 'tools/pass13_kitchen_front_other_sources.json',
        'wa27_0026': 'Distant and foliage obscures middle wall landing; no independent middle station.',
        'wa27_0027': 'Near prominent support belongs to outer corner arrangement. Dense small tree covers the middle beam landing; useful for overall canopy/corner checks only.',
        'crossSourceConclusion': 'The station trial is supported by21 source-visible fixed masonry and the unchanged provisional camera;26/27 do not independently verify it.'
    },
    'blueLeaves': {
        'currentState': 'Both open at illustrative-88degree controller basis; exact source angle unmeasured.',
        'decision': 'Keep blue leaf outlines out of the pier station inversion. A source-specific angle mismatch remains possible but no second numeric angle proposal is justified here.',
        'reason': 'Hinge/free-edge and occlusion interpretation require native comparison. Changing movable leaves must not move fixed masonry/aperture anchors or be used to explain the middle-support station.'
    },
    'qualityDecision': {'wa27_0021': 'needs_work', 'good': 65, 'needsWork': 10,
                         'unverified': 5, 'total': 80, 'goodPercent': 81.25,
                         'change': 'No count change; bounded post-only geometry correction accepted provisionally'},
    'reproduce': 'Use the primary-runtime Python to run tools/review_kitchen_front_station_pass13.py'
}
(ROOT / 'tools/pass13_kitchen_front_station_review.json').write_text(json.dumps(out, indent=2)+'\n')
print(json.dumps({'meanPierX': out['fixedCameraWallInversion']['meanStationX'],
                  'postTrials': post_trials,
                  'applicationMutationByThisDiagnosticScript': False}, indent=2))
