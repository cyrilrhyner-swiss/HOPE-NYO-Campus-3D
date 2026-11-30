"""Read-only camera refit for the kitchen's corrected middle support."""
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

ROOT = Path(__file__).resolve().parent.parent
prior = ROOT / 'tools/review_kitchen_front_fit_pass11.py'
scope = {'__file__': str(prior)}
exec(compile(prior.read_text().split('rows=[]')[0], str(prior), 'exec'), scope)
project, pts, lower, upper = (scope[k] for k in ('project', 'pts', 'lo', 'hi'))

# The runtime replacement was installed in pass 13; everything else retains
# the same source anchors. The source dimensions are 1536 by 2048 pixels.
pts[4] = ('middle_post_top', [-7.68, 2.63, 43.98], [559, 839], 1)
pose = json.loads((ROOT / 'tools/photo_refinements_pass11_20261117.json').read_text())['wa27_0021']['candidatePose']
baseline = [*pose['eye'], pose['yaw'], pose['el'], pose['fovDeg'], pose['rollDeg']]
seeds = [baseline, [-11.3, 1.7, 43.2, -1.8, -.1, 80, 0], [-14, 1.7, 39.5, -2.1, -.1, 60, 0]]
cases = [('all_anchor', list(range(10))), ('aperture_and_post', list(range(7))),
         ('facade_roof_holdout_post', [0, 1, 2, 3, 5, 6, 8]),
         ('aperture_post_roof', [0, 1, 2, 3, 4, 5, 6, 8])]
out = {'photoKey': 'wa27_0021', 'sourceSize': [1536, 2048],
       'decision': 'No accepted camera; keep needs_work and all user-directed planting.',
       'limitations': ['All points are manually identified within a photographic frame.',
                       'Canopy, roof and aperture geometry remain estimates.',
                       'A lower selected-anchor error does not establish a good whole-frame match.'],
       'cases': []}
for name, ids in cases:
    def residual(x):
        return np.concatenate([(project(p, x) - uv)*np.sqrt(w) for n, p, uv, w in (pts[i] for i in ids)])
    runs = [least_squares(residual, seed, bounds=(lower, upper), loss='soft_l1',
                          f_scale=25, max_nfev=1600) for seed in seeds]
    result = min(runs, key=lambda r: sum(residual(r.x)**2))
    marks = []
    for n, p, uv, w in pts:
        marks.append({'name': n, 'source': uv,
                      'baselineError': (project(p, baseline) - uv).tolist(),
                      'candidateError': (project(p, result.x) - uv).tolist(),
                      'fit': n in [pts[i][0] for i in ids]})
    out['cases'].append({'name': name, 'pose': result.x.tolist(), 'fitIds': ids,
                         'baselineRms': float(np.sqrt(np.mean(residual(baseline)**2))),
                         'candidateRms': float(np.sqrt(np.mean(residual(result.x)**2))),
                         'activeBounds': result.active_mask.tolist(), 'marks': marks})
target = ROOT / 'tools/pass14_kitchen_post_camera_review.json'
target.write_text(json.dumps(out, indent=2) + '\n')
print(json.dumps({'output': str(target), 'decision': out['decision'],
                  'rms': {r['name']: [r['baselineRms'], r['candidateRms']] for r in out['cases']}}, indent=2))
