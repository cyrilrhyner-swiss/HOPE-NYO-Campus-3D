"""Read-only shared gate-axis diagnostic; current B geometry and source pixels unchanged."""
import json,math,numpy as np
from scipy.optimize import least_squares
from pathlib import Path
W,H=2560,1182;asp=W/H
prior=json.load(open('tools/pass9_gate_review.json'))
keys=['p_0515_0039','p_0515_0043']
# These are existing current-world points, not proposed relocated building corners.
gate=np.array([[10.795,2.04,.5693],[10.795,0,.5693],[15.155,2.04,.297754],[15.155,0,.297754]])
roof=np.array([[14.55,4.46,36.95],[14.55,4.46,7.55],[11.6,2.91,36.95],[11.6,2.91,11.49]])
gateUV={k:np.array([a['photo'] for a in prior['candidates'][k]['anchors'][:4]]) for k in keys}
roofUV={k:np.array([a['photo'] for a in prior['candidates'][k]['anchors'][4:]]) for k in keys}
sourceLines39=[([[1686,767],[2560,535]],roof[:2]),([[1614,835],[2560,669]],roof[2:])]
sourceBase43=([15,.08,8],[2345,892]);sourceBase39=([15,.08,36.5],[1731,955])
def proj(p,w):
 x,y,z,yaw,el,fov,roll=p;sy,cy=np.sin(yaw),np.cos(yaw);se,ce=np.sin(el),np.cos(el);c,s=np.cos(np.deg2rad(roll)),np.sin(np.deg2rad(roll));d=np.array(w)-[x,y,z]
 right=np.array([cy,0,-sy]);up=np.array([-sy*se,ce,-cy*se]);forward=np.array([-sy*ce,-se,-cy*ce]);dep=np.maximum(d@forward,.03);xx=d@right*c-d@up*s;yy=d@up*c+d@right*s;t=np.tan(np.deg2rad(fov)/2)
 return np.stack([.5-xx/(2*dep*t*asp),.5-yy/(2*dep*t)],axis=-1)
def linedist(uv,line):
 a,b=np.array(line)/[W,H];v=(b-a)*[asp,1];v/=np.linalg.norm(v);n=np.array([-v[1],v[0]]);return ((uv-a)*[asp,1])@n
# Diagnostic gate translation follows the existing local left/gap line, maintaining width/angle.
slope=(.457754-.7293)/4
lo=np.array([-15,.8,-35,-3.9,-.5,20,-4]*2+[-12.]);hi=np.array([14.4,2.3,-2,-2.4,.2,110,4]*2+[0.])
seed=np.array([4,1.5,-12,-3.0,-.13,45,.3,2,1.5,-18,-3.0,-.10,45,.5,-6.])
def residual(p,fixed=None):
 delta=p[-1] if fixed is None else fixed;g=gate+[delta,0,delta*slope];out=[]
 for idx,key in enumerate(keys):
  cam=p[idx*7:(idx+1)*7];out.extend(((proj(cam,g)-gateUV[key])*[asp,1]).ravel())
  if idx==0:
   out.extend(((proj(cam,roof[[0,2]])-roofUV[key])*[asp,1]).ravel())
   for line,world in sourceLines39:out.extend(linedist(proj(cam,world),line))
   # Independent far base is weak because its exact brick/plinth junction is partly shaded.
   out.extend((((proj(cam,[sourceBase39[0]])[0]-np.array(sourceBase39[1])/[W,H])*[asp,1])*.5).tolist())
  else:
   out.extend(((proj(cam,roof)-roofUV[key])*[asp,1]).ravel())
   out.extend((((proj(cam,[sourceBase43[0]])[0]-np.array(sourceBase43[1])/[W,H])*[asp,1])*.8).tolist())
 return np.array(out)
def pose(cam,key):
 return {'geometryFrame':'V33','eye':cam[:3].tolist(),'yaw':float(cam[3]),'el':float(cam[4]),'fovDeg':float(cam[5]),'rollDeg':float(cam[6]),'dist':prior['candidates'][key]['originalRecord']['dist']}
rng=np.random.default_rng(1239);output={}
for label,fixed in [('fixed_current_gate',0.),('shared_slide_diagnostic',None)]:
 fits=[]
 for n in range(18):
  start=seed if n==0 else np.clip(seed+rng.normal(0,[3,.2,3,.15,.08,12,1]*2+[2]),lo+1e-6,hi-1e-6)
  fit=least_squares(lambda p:residual(p,fixed),start,bounds=(lo,hi),max_nfev=1000,loss='soft_l1',f_scale=.02)
  fits.append(fit)
 fit=min(fits,key=lambda q:np.mean(residual(q.x,fixed)**2));p=fit.x;delta=float(p[-1] if fixed is None else fixed);g=gate+[delta,0,delta*slope]
 output[label]={'gateSlideX':delta,'gateSlideZ':delta*slope,'clearOpening':[[10.975+delta,.7293+delta*slope],[14.975+delta,.457754+delta*slope]],'rmsPerCoordinatePixels':float(np.sqrt(np.mean(residual(p,fixed)**2))*H),'activeBounds':[i for i in range(len(p)) if min(abs(p[i]-lo[i]),abs(p[i]-hi[i]))<.001], 'photos':{}}
 for idx,key in enumerate(keys):
  cam=p[idx*7:(idx+1)*7];uv=proj(cam,g);targets=gateUV[key];roofids=[0,2] if idx==0 else list(range(4));rp=proj(cam,roof[roofids]);rt=roofUV[key]
  output[label]['photos'][key]={'pose':pose(cam,key),'gateErrorsPixels':((uv-targets)*[W,H]).tolist(),'gateRmsPixels':float(np.sqrt(np.mean(((uv-targets)*[W,H])**2))),'roofErrorsPixels':((rp-rt)*[W,H]).tolist(),'projectedRoofPixels':(proj(cam,roof)*[W,H]).tolist()}
Path('./gate-shared-setout-pass12.json').write_text(json.dumps(output,indent=2)+'\n')
print(json.dumps(output,indent=2))
