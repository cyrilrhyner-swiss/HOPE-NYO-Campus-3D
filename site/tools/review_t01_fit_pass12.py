"""Camera-only T01 fit against actual current infill/fascia levels; no app writes."""
import json,math,hashlib
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
BASE=Path(__file__).resolve().parents[1];W,H=2560,1920;aspect=W/H
runtime=json.loads((BASE/'tools/pass12_t01_runtime.json').read_text())
def project(p,world):
 x,y,z,yaw,el,fov,roll=p[:7];sy,cy=np.sin(yaw),np.cos(yaw);se,ce=np.sin(el),np.cos(el);c,s=np.cos(np.deg2rad(roll)),np.sin(np.deg2rad(roll));d=np.asarray(world)-[x,y,z];right=np.array([cy,0,-sy]);up=np.array([-sy*se,ce,-cy*se]);forward=np.array([-sy*ce,-se,-cy*ce]);dep=d@forward;xx=d@right*c-d@up*s;yy=d@up*c+d@right*s;t=np.tan(np.deg2rad(fov)/2);dep=np.maximum(dep,.03)
 return np.stack([.5-xx/(2*dep*t*aspect),.5-yy/(2*dep*t)],axis=-1)
def linedist(uv,line):
 p0,p1=np.array(line)/[W,H];delta=(p1-p0)*[aspect,1];delta/=np.linalg.norm(delta);normal=np.array([-delta[1],delta[0]]);return ((uv-p0)*[aspect,1])@normal
# Updated actual brick-infill top, not obsolete2.65m wall-only top. Ground/plinth anchors are separate.
points=[('screen right coping',[39.98,1.58,36.89553],[922,978],1),('screen right plinth',[39.98,.22,36.89553],[911,1535],.6),('accessible front left upper brick corner',[41.050857,2.7455,36.98553],[1075,476],1),('accessible front left base',[41.050857,.02,36.90553],[1055,1738],.7),('accessible near front right upper brick corner',[43.530857,2.7455,36.98553],[1770,233],1),('accessible near front right ground corner',[43.610857,.02,36.90553],[1790,1856],.8),('side rear plinth',[43.610857,.22,41.86553],[2208,1571],.8),('roof left low fascia midpoint',[33.830857,2.825,36.68553],[166,686],.8),('roof right rear fascia midpoint',[43.830857,3.176,42.08553],[2460,653],.8)]
lines=[('front fascia physical low eave',[[x,2.825,36.68553] for x in [35.8,39.,42.,43.83]],[[166,686],[1395,0]],.8),('right side fascia',[[43.830857,2.825+.065*(z-36.68553),z] for z in [37.2,39,41.6]],[[2117,0],[2460,653]],.8)]
hinge=[42.586094,36.968209]
def leafpts(angle):
 a=math.radians(angle);free=[hinge[0]-.96*math.cos(a),hinge[1]-.96*math.sin(a)]
 return [[free[0],1.98,free[1]],[hinge[0],1.98,hinge[1]],[free[0],.03,free[1]],[hinge[0],.03,hinge[1]]]
leaftarget=np.array([[1190,754],[1580,712],[1195,1809],[1600,1900]])/[W,H]
lo=np.array([43.72,.8,28.,1.7,-.45,35,-5]);hi=np.array([54.,2.6,36.3,2.95,.3,120,5]);rng=np.random.default_rng(1201);seed=np.array([44.5,1.5,34.5,2.4,-.1,65,0]);out={}
for name,leafweight in [('actual-infill-and-fascia',0),('joint-current60-degree-leaf',.7)]:
 def fun(p):
  q=[]
  for n,w,t,weight in points:q.extend(((project(p,[w])[0]-np.array(t)/[W,H])*[aspect,1]*weight).tolist())
  for n,w,t,weight in lines:q.extend((linedist(project(p,w),t)*weight).tolist())
  if leafweight:q.extend(((project(p,leafpts(60))-leaftarget)*[aspect,1]*leafweight).ravel().tolist())
  return np.array(q)
 fits=[]
 for start in [seed]+[np.clip(seed+rng.normal(0,[1,.2,1,.2,.08,12,1.4]),lo+1e-4,hi-1e-4) for i in range(25)]:
  f=least_squares(fun,start,bounds=(lo,hi),loss='soft_l1',f_scale=.04,max_nfev=750);fits.append(f)
 f=min(fits,key=lambda f:np.sum(fun(f.x)**2));p=f.x
 out[name]={'candidatePose':dict(geometryFrame='V33',eye=p[:3].tolist(),yaw=float(p[3]),el=float(p[4]),fovDeg=float(p[5]),rollDeg=float(p[6]),dist=9),'rmsPixels':float(np.sqrt(np.mean(fun(p)**2))*H),'points':[dict(name=n,world=w,source=t,projected=(project(p,[w])[0]*[W,H]).tolist(),weight=weight) for n,w,t,weight in points],'roofLines':[dict(name=n,source=t,rmsPixels=float(np.sqrt(np.mean(linedist(project(p,w),t)**2))*H)) for n,w,t,weight in lines],'leafHoldouts':{'angle':60,'source':(leaftarget*[W,H]).tolist(),'projected':(project(p,leafpts(60))*[W,H]).tolist()},'activeBounds':[i for i in range(7) if min(abs(p[i]-lo[i]),abs(p[i]-hi[i]))<.001]}
# An uninstalled diagnostic lets only photo leaf angle vary. Structural aperture staysexact.
name='uninstalled-camera-plus-leaf-angle-diagnostic';lob=np.r_[lo,5];hib=np.r_[hi,85];seedb=np.r_[seed,45]
def funangle(p):
 q=[]
 for n,w,t,weight in points:q.extend(((project(p,[w])[0]-np.array(t)/[W,H])*[aspect,1]*weight).tolist())
 for n,w,t,weight in lines:q.extend((linedist(project(p,w),t)*weight).tolist())
 q.extend(((project(p,leafpts(p[7]))-leaftarget)*[aspect,1]*.7).ravel().tolist());return np.array(q)
fits=[]
for start in [seedb]+[np.clip(seedb+rng.normal(0,[1,.2,1,.2,.08,12,1.4,15]),lob+1e-4,hib-1e-4) for i in range(20)]:
 f=least_squares(funangle,start,bounds=(lob,hib),loss='soft_l1',f_scale=.04,max_nfev=750);fits.append(f)
f=min(fits,key=lambda f:np.sum(funangle(f.x)**2));p=f.x
out[name]={'candidatePose':dict(geometryFrame='V33',eye=p[:3].tolist(),yaw=float(p[3]),el=float(p[4]),fovDeg=float(p[5]),rollDeg=float(p[6]),dist=9),'photoLeafAngleDeg':float(p[7]),'rmsPixels':float(np.sqrt(np.mean(funangle(p)**2))*H),'leafProjected':(project(p,leafpts(p[7]))*[W,H]).tolist(),'status':'diagnostic only; no angle/geometry edit'}
(BASE/'tools/pass12_t01_fit.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:{x:v for x,v in j.items() if x in ['candidatePose','rmsPixels','photoLeafAngleDeg','activeBounds']} for k,j in out.items()},indent=2))
