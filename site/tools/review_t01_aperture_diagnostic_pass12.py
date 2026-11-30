"""Uninstalled bounded right-jamb hypothesis; all source/CAD/app files unchanged."""
import json,math,numpy as np
from pathlib import Path
from scipy.optimize import least_squares
ns={'__file__':str(Path(__file__).with_name('review_t01_fit_pass12.py'))};source=Path(__file__).with_name('review_t01_fit_pass12.py').read_text();exec(source.split('for name,leafweight in ')[0],ns)
project,linedist,points,lines=map(ns.get,['project','linedist','points','lines']);W,H,aspect=2560,1920,4/3
src=np.array([[1190,754],[1580,712],[1195,1809],[1600,1900]])/[W,H]
lo=np.array([43.72,.8,28.,1.7,-.45,35,-5]);hi=np.array([54.,2.6,36.3,2.95,.3,120,5]);rng=np.random.default_rng(12012)
def leaf(angle,width=1.44):
 a=math.radians(angle);hx=42.596094+(width-1);hz=36.98553
 def p(u,y):return [hx-math.cos(a)*width*u,y,hz-math.sin(a)*width*u]
 return [p(.98,1.98),p(.02,1.98),p(.98,.03),p(.02,.03)]
out={}
for mode in ['nominal1m-current60deg','right-jamb-plus44cm-current60deg','right-jamb-plus44cm-photo-angle-diagnostic']:
 freeangle=mode.endswith('angle-diagnostic');width=1.0 if mode.startswith('nominal') else 1.44
 lob=np.r_[lo,-88] if freeangle else lo;hib=np.r_[hi,88] if freeangle else hi;seed=np.array([44.4,1.3,34.4,2.4,-.08,63,2.4]+([-25]if freeangle else[]))
 def fun(p):
  q=[]
  for name,w,t,weight in points:q.extend(((project(p,[w])[0]-np.array(t)/[W,H])*[aspect,1]*weight).tolist())
  for name,w,t,weight in lines:q.extend((linedist(project(p,w),t)*weight).tolist())
  q.extend(((project(p,leaf(p[7]if freeangle else 60,width))-src)*[aspect,1]*1.1).ravel().tolist());return np.array(q)
 fits=[]
 for start in [seed]+[np.clip(seed+rng.normal(0,[.6,.2,.6,.12,.06,8,1.2]+([15]if freeangle else[])),lob+1e-4,hib-1e-4)for _ in range(20)]:
  f=least_squares(fun,start,bounds=(lob,hib),loss='soft_l1',f_scale=.04,max_nfev=650);fits.append(f)
 f=min(fits,key=lambda f:np.sum(fun(f.x)**2));p=f.x
 out[mode]={'openingHypothesis':[41.596094,42.596094+(width-1),36.98553],'leafAngle':float(p[7])if freeangle else 60,'candidatePose':dict(geometryFrame='V33',eye=p[:3].tolist(),yaw=float(p[3]),el=float(p[4]),fovDeg=float(p[5]),rollDeg=float(p[6]),dist=9),'rmsPixels':float(np.sqrt(np.mean(fun(p)**2))*H),'leafProjection':(project(p,leaf(p[7]if freeangle else 60,width))*[W,H]).tolist(),'masonryProjection':[{**{'name':name,'source':t,'world':w},'projected':(project(p,[w])[0]*[W,H]).tolist()}for name,w,t,weight in points],'status':'uninstalled diagnostic; source geometry/CAD unchanged'}
Path(__file__).with_name('pass12_t01_aperture_diagnostic.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:{x:v for x,v in q.items()if x in ['rmsPixels','leafAngle','candidatePose']}for k,q in out.items()},indent=2))
