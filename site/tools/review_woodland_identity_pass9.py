"""Read-only source-to-source feature check; requires NumPy and OpenCV.
Positive matches require visual review; absence does not prove different buildings.
No application assets, cameras or original images are modified.
"""
import argparse, hashlib, json, pathlib, re
import cv2
import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument('--output', required=True)
args = parser.parse_args()
root = pathlib.Path(__file__).resolve().parents[1]
manifest = json.loads((root / 'tools/display-photo-manifest.json').read_text())['photos']
records = json.loads(re.search(r'<script id="hopePhotoCalibrationData" type="application/json">(.*?)</script>', (root / 'dist/index.html').read_text(), re.S).group(1))['views']
for record in records:
    manifest.setdefault(record['photoKey'], {'originalSrc': 'assets/media/' + record['photoSha256'] + '.jpg', 'originalSha256': record['photoSha256']})
polygons = {
    'p_0515_0052': [[0, 200], [370, 330], [310, 1181], [0, 1181]],
    'p_0515_0025': [[120, 410], [1000, 480], [1000, 720], [120, 720]],
    'p_0515_0029': [[1400, 470], [2559, 460], [2559, 900], [1400, 900]],
}
targets = ['p_0515_0025', 'p_0515_0029', 'p_0515_0056', 'p_0515_0058', 'b', 'bRear', 'a', 'aRear', 'p_0518_0040', 'p_0518_0042', 'p_0518_0045', 'p_0518_0053', 'p_0518_0057', 'oct26_kitchen', 'wa27_0020', 'wa27_0023', 'oct26_b_tank', 'oct26_office_tank', 'oct26_storage_tank']
sift = cv2.SIFT_create(nfeatures=10000, contrastThreshold=.025, edgeThreshold=12)
images, features = {}, {}
for key in set(targets) | set(polygons):
    path = root / 'dist' / manifest[key]['originalSrc']
    assert hashlib.sha256(path.read_bytes()).hexdigest() == manifest[key]['originalSha256']
    image = cv2.imread(str(path))
    images[key] = image
    features[key] = sift.detectAndCompute(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY), None)
reports = {}
for source, polygon in polygons.items():
    image = images[source]
    mask = np.zeros(image.shape[:2], np.uint8)
    cv2.fillPoly(mask, [np.array(polygon, np.int32)], 255)
    ka, da = sift.detectAndCompute(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY), mask)
    matches = []
    for target in targets:
        if source == target:
            continue
        kb, db = features[target]
        pairs = cv2.BFMatcher().knnMatch(da, db, k=2)
        good = [a for a, b in pairs if a.distance < .7 * b.distance]
        inliers = 0
        if len(good) >= 4:
            pa = np.float32([ka[x.queryIdx].pt for x in good])
            pb = np.float32([kb[x.trainIdx].pt for x in good])
            matrix, selected = cv2.findHomography(pa, pb, cv2.RANSAC, 4.)
            if selected is not None:
                inliers = int(selected.sum())
        matches.append({'target': target, 'ratioMatches': len(good), 'homographyInliers': inliers, 'targetSha256': manifest[target]['originalSha256']})
    reports[source] = {'sourceSha256': manifest[source]['originalSha256'], 'maskPolygonPixels': polygon, 'sourceFeatures': len(ka), 'targets': matches}
result = {'method': 'SIFT 10000 features, contrast .025, edge12; descriptor ratio<.7; RANSAC4px; source masks include only conservative brick crop for52 and architecture region with intervening foliage for25/29.', 'opencvVersion': cv2.__version__, 'limitations': 'Failure to find a homography is inconclusive when the same wall patch is not visible or source resolution/occlusion differs. A numerical match would still need source-region and whole-image visual confirmation.', 'reports': reports}
pathlib.Path(args.output).write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps({key: {'sourceFeatures': item['sourceFeatures'], 'maxRatioMatches': max(x['ratioMatches'] for x in item['targets']), 'maxHomographyInliers': max(x['homographyInliers'] for x in item['targets'])} for key, item in reports.items()}))
