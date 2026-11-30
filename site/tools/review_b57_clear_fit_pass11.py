# Whole-building + full actual tank silhouette camera fit, geometry unchanged.
import json,math,numpy as np
from scipy.optimize import least_squares
from pathlib import Path
r=json.load(open('./b-corner-runtime-pass11.json'));meshes={m['id']:m for m in r['meshes']};W,H=2560,1182;aspect=W/H
common=Path('tools/review_b_corner_fit_pass11.py').read_text().split('# Right outer')[0];exec(common[common.index('def project'):])
tank=np.unique(np.concatenate([np.array(meshes[i]['raw']).reshape(-1,6)[:,:3] for i in ['tanks-body','tanks-rim']]),axis=0)
points=[('main high forest roof tip',[14.55,4.46,7.55],[1165,85],1),('main low courtyard roof tip',[22.3,3.6,7.55],[1745,500],1),('canopy outer front tip',[11.6,2.91,11.49],[448,507],1),('canopy inner front tip',[15.2,3.19,11.49],[855,475],1),('near forest wall base',[15,.13,8],[1240,1000],1.5),('far courtyard wall base',[21.85,.13,8],[1715,900],1.5)]
lo=np.array([8.5,1.1,4.2,-3.2,-.7,25,-5]);hi=np.array([14.4,2.3,7.3,-1.3,.4,110,5]);seed=np.array([10.0,1.59,4.5,-2.324,-.060,65.34,.596]);rng=np.random.default_rng(57);out={}
for weight in [.7]:
 def fun(p):
  q=[]
  for name,w,t,ww in points:q.extend(((project(p,[w])[0]-np.array(t)/[W,H])*[aspect,1]*ww).tolist())
  uv=project(p,tank);b=np.r_[uv.min(axis=0),uv.max(axis=0)];q.extend(((b-np.array([1885,577,2335,940])/[W,H,W,H])*[aspect,1,aspect,1]*weight).tolist());return np.array(q)
 fits=[]
 for start in [seed]+[np.clip(seed+rng.normal(0,[2,.2,2,.2,.1,10,2]),lo+1e-5,hi-1e-5) for i in range(25)]:
  fits.append(least_squares(fun,start,bounds=(lo,hi),max_nfev=800))
 f=min(fits,key=lambda f:np.mean(fun(f.x)**2));p=f.x;uv=project(p,tank);b=np.r_[uv.min(axis=0),uv.max(axis=0)]
 out[str(weight)]={'pose':dict(eye=p[:3].tolist(),yaw=float(p[3]),el=float(p[4]),fovDeg=float(p[5]),rollDeg=float(p[6]),dist=r['photos']['p_0518_0057']['originalRecord']['dist'],geometryFrame='V33'),'points':[dict(name=name,world=w,target=t,projected=(project(p,[w])[0]*[W,H]).tolist(),errorPixels=float(np.linalg.norm(project(p,[w])[0]*[W,H]-t))) for name,w,t,ww in points],'tankBox':(b*[W,H,W,H]).tolist(),'rmsPixels':float(np.sqrt(np.mean(fun(p)**2))*H),'activeBounds':[i for i in range(7) if min(abs(p[i]-lo[i]),abs(p[i]-hi[i]))<.001]}
print(json.dumps(out,indent=2));Path('./b57-clear-fit-pass11.json').write_text(json.dumps(out,indent=2)+'\n')
