"""Read-only source continuity test using newly identified kitchen photo49.

Original images, application geometry, calibration and camera defaults are not
modified. Positive numeric matches still require source-region visual review.
"""
import hashlib
import itertools
import json
import pathlib
import re

import cv2
import numpy as np
from PIL import Image, ImageDraw

root = pathlib.Path(__file__).resolve().parents[1]
html = (root / 'dist/index.html').read_text()
records = json.loads(re.search(r'<script id="hopePhotoCalibrationData" type="application/json">(.*?)</script>', html, re.S)[1])['views']
record = {v['photoKey']: v for v in records}
anchor = 'p_0515_0049'
targets = ['p_0515_0025', 'p_0515_0029', 'p_0515_0046', 'p_0515_0047', 'p_0515_0075']
keys = [anchor, *targets]
control = 'p_0515_0052'
sift = cv2.SIFT_create(nfeatures=14000, contrastThreshold=.025, edgeThreshold=12)
images, features, source = {}, {}, {}
for key in [*keys, control]:
    p = root / 'dist/assets/media' / (record[key]['photoSha256'] + '.jpg')
    digest = hashlib.sha256(p.read_bytes()).hexdigest()
    assert digest == record[key]['photoSha256']
    image = cv2.imread(str(p))
    images[key] = image
    features[key] = sift.detectAndCompute(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY), None)
    source[key] = {'sourceOriginal': str(p.relative_to(root / 'dist')), 'sha256': digest, 'size': [image.shape[1], image.shape[0]], 'originalRecord': record[key], 'featureCount': len(features[key][0])}

def match(a, b, ratio):
    ka, da = features[a]
    kb, db = features[b]
    pairs = cv2.BFMatcher().knnMatch(da, db, k=2)
    good = [m for m, n in pairs if m.distance < ratio * n.distance]
    pa = np.float32([ka[m.queryIdx].pt for m in good])
    pb = np.float32([kb[m.trainIdx].pt for m in good])
    matrix, selected = (None, None)
    if len(good) >= 4:
        matrix, selected = cv2.findHomography(pa, pb, cv2.RANSAC, 4.)
    all_inliers = [i for i in range(len(good)) if selected is not None and selected[i, 0]]
    unique = []
    for i in all_inliers:
        row = {'source': pa[i].tolist(), 'target': pb[i].tolist(), 'distance': float(good[i].distance)}
        if not any(np.linalg.norm(pa[i] - x['source']) < 2 and np.linalg.norm(pb[i] - x['target']) < 2 for x in unique):
            unique.append(row)
    out = {'source': a, 'target': b, 'ratio': ratio, 'ratioMatches': len(good), 'homographyInliers': len(all_inliers), 'uniquePhysicalSourcePoints': len(unique)}
    if len(unique) >= 8:
        out['homography'] = matrix.tolist()
        out['inliers'] = unique
        pts = np.array([x['source'] for x in unique])
        out['sourceInlierBounds'] = [*pts.min(axis=0).tolist(), *pts.max(axis=0).tolist()]
    return out

reports = []
positive_control = match(anchor, control, .65)
for target in targets:
    for ratio in [.65, .72]:
        reports.append(match(anchor, target, ratio))
# A group of unverified sources may form an intermediate chain, but such a
# group remains unlocated unless linked to the independently identified49.
for a, b in itertools.combinations(targets, 2):
    reports.append(match(a, b, .65))

out = {'pass': 13, 'date': '2026-11-17', 'anchor': anchor, 'opencvVersion': cv2.__version__, 'method': 'Full-original SIFT14000/contrast.025/edge12, descriptor ratios .65 strict and .72 exploratory; RANSAC4px; independent points deduplicated within2px in both sources. Five unverified sources are also cross-checked at the strict ratio for intermediate continuity. No match establishes surveyed plant coordinates.', 'positiveControl': positive_control, 'sources': source, 'matches': reports, 'limits': ['Only a spread, visually coherent source match can establish continuity; a four-point homography is not proof.', 'Failure to match is inconclusive under occlusion, viewpoint and repeated vegetation.', 'No application/camera/quality status is changed by this script.']}
(root / 'tools/pass13_woodland_chain_matches.json').write_text(json.dumps(out, indent=2) + '\n')

# Inspection sheet only; original images remain byte-exact.
sheet = Image.new('RGB', (1440, 780), '#f4f3ee')
d = ImageDraw.Draw(sheet)
for i, key in enumerate(keys):
    im = Image.fromarray(cv2.cvtColor(images[key], cv2.COLOR_BGR2RGB))
    im.thumbnail((470, 345))
    x, y = (i % 3) * 480, (i // 3) * 390
    sheet.paste(im, (x, y + 28))
    d.text((x + 8, y + 7), key + (' - confirmed kitchen' if key == anchor else ' - unverified'), fill='#142c24')
sheet.save(root / 'docs/qa/pass13-woodland-source-sheet.jpg', quality=90)
print(json.dumps({'positiveControl': {k: positive_control[k] for k in ['ratioMatches', 'homographyInliers', 'uniquePhysicalSourcePoints']}, 'matches': [{'source': x['source'], 'target': x['target'], 'ratio': x['ratio'], 'matches': x['ratioMatches'], 'inliers': x['homographyInliers'], 'unique': x['uniquePhysicalSourcePoints']} for x in reports]}, indent=2))
