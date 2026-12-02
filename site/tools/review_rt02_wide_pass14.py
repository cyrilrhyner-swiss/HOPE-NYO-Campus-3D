"""Read-only wide camera search for RT02 video photo; no geometry edits.

First run node tools/review_video_rt02_runtime_pass10.cjs to write the actual
current model's tank vertices and saved camera to the system temporary folder.
"""
import json
import sys
import tempfile
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

ROOT = Path(__file__).resolve().parent.parent
runtime = Path(tempfile.gettempdir()) / 'hope-pass10-video-runtime.json'
if not runtime.exists():
    raise SystemExit('Run node tools/review_video_rt02_runtime_pass10.cjs first')

# Reuse the previous diagnostic's projection and actual tank-mesh selection.
source = (ROOT / 'tools/review_video_rt02_fit_pass10.py').read_text().split('studies=[]')[0]
old_argv = sys.argv
sys.argv = ['review', str(runtime)]
scope = {}
exec(compile(source, 'review_video_rt02_fit_pass10.py', 'exec'), scope)
sys.argv = old_argv
project, residual, tank, pts, baseline = (scope[k] for k in ('project', 'residual', 'tank', 'pts', 'seed'))

# Additional visible near corner. Points are manually read to roughly 5 px;
# the rear corner and annotated trunk are retained from the pass-10 study.
pts.extend([
    ([52.533709, 3.0, 6.84], [69, 130], 'nearCornerTop'),
    ([52.533709, 0, 6.84], [69, 280], 'nearCornerBase'),
])
lower = np.array([20, .8, -8, -2.8, -.6, 25, -10])
upper = np.array([60, 2.6, 45, .2, .6, 110, 10])
seeds = [baseline, [35, 1.7, 22, -.6, 0, 65, 0], [40, 1.7, 19, -.6, 0, 60, 0],
         [45, 1.7, 15, -.6, 0, 60, 0], [35, 1.7, 33, -.6, 0, 60, 0],
         [48, 1.7, 8, -.6, 0, 60, 0]]
cases = [('all_three', [0, 1, 2, 7, 8], 1),
         ('facade_and_tank_without_tree', [0, 1, 7, 8], 1),
         ('prioritize_facade_tree', [0, 1, 2, 7, 8], .3),
         ('include_unconfirmed_trees', [0, 1, 2, 7, 8, 3, 5], 1)]
out = {'photoKey': 'oct26_video_rt02_trees', 'size': [768, 432],
       'decision': 'No accepted camera; keep needs_work and preserve the user-moved tank and trees.',
       'limitations': ['Manually estimated marks and uncertain source dimensions.',
                       'Other trunk identities are hypotheses; marker443 has prior user annotation.',
                       'Fit alone does not establish survey coordinates; whole-frame visual review is required.'],
       'cases': []}
for name, ids, tank_weight in cases:
    fun = lambda v: residual(v, ids, tank_weight)
    runs = [least_squares(fun, np.array(seed), bounds=(lower, upper), max_nfev=700,
                          loss='soft_l1', f_scale=15) for seed in seeds]
    result = min(runs, key=lambda r: np.linalg.norm(fun(r.x)))
    q, _ = project(tank, result.x)
    box = [float(q[:, 0].min()), float(q[:, 1].min()), float(q[:, 0].max()), float(q[:, 1].max())]
    marks = []
    for i in [0, 1, 2, 7, 8]:
        point, image, mark = pts[i]
        uv, depth = project(point, result.x)
        marks.append({'name': mark, 'source': image, 'predicted': uv.tolist(),
                      'errorPixels': (uv - image).tolist(), 'fit': i in ids})
    out['cases'].append({'name': name, 'fitIds': ids, 'tankWeight': tank_weight,
                         'pose': result.x.tolist(), 'activeBounds': result.active_mask.tolist(),
                         'rmsPerCoordinate': float(np.sqrt(np.mean(np.asarray(fun(result.x))**2))),
                         'tankBox': box, 'marks': marks})
target = ROOT / 'tools/pass14_rt02_wide_review.json'
target.write_text(json.dumps(out, indent=2) + '\n')
print(json.dumps({'output': str(target), 'decision': out['decision'],
                  'rms': {r['name']: r['rmsPerCoordinate'] for r in out['cases']}}, indent=2))
