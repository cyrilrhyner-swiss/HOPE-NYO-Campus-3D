"""Read-only shared gate-station fit with independent per-photo cameras.
Uses current B footprint/roof and unchanged gate width/angle/height. No app writes.
"""
import json, math, argparse
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
W,H=2560,1182; asp=W/H
old=json.load(open('tools/pass12_gate_review.json'))
prior=json.load(open('tools/pass9_gate_review.json'))
keys=['p_0515_0039','p_0515_0043','p_0515_0071']
roof=np.array([[14.55,4.46,36.95],[14.55,4.46,7.55],[11.6,2.91,36.95],[11.6,2.91,11.49]])
# Outside photographs see the street/front face; 71 sees the back/campus face.
gate_front=np.array([[10.795,2.04,.5693],[10.795,0,.5693],[15.155,2.04,.297754],[15.155,0,.297754]])
gate71=np.array([[10.795,2.04,.8893],[10.795,0,.8893],[15.155,2.04,.617754]])
near_right_edge71=np.array([[14.975,y,.617754] for y in [.0,1.02,2.04]])
corner71=np.array([[15,y,8] for y in [.08,2.2,4.2]])
canopy71=np.array([[11.6,2.91,11.49]])
slope=(.457754-.7293)/4
UVgate={k:np.array([a['photo'] for a in prior['candidates'][k]['anchors'][:4]]) for k in keys[:2]}
UVroof={k:np.array([a['photo'] for a in prior['candidates'][k]['anchors'][4:]]) for k in keys[:2]}
UVgate71=np.array([[208,781],[169,1084],[49,758]])/[W,H]
line_near71=np.array([[103,763],[67,1182]])
line_corner71=np.array([[2087,0],[2127,1182]])
UVcanopy71=np.array([[2038,411]])/[W,H]
lines39=[([[1686,767],[2560,535]],roof[:2]),([[1614,835],[2560,669]],roof[2:])]
base43=(np.array([[15,.08,8]]),np.array([[2345,892]])/[W,H])
base39=(np.array([[15,.08,36.5]]),np.array([[1731,955]])/[W,H])
def proj(p,w,depth=False):
 x,y,z,yaw,el,fov,roll=p;sy,cy=np.sin(yaw),np.cos(yaw);se,ce=np.sin(el),np.cos(el);c,s=np.cos(np.deg2rad(roll)),np.sin(np.deg2rad(roll));d=np.asarray(w)-[x,y,z]
 right=np.array([cy,0,-sy]);up=np.array([-sy*se,ce,-cy*se]);forward=np.array([-sy*ce,-se,-cy*ce]);dep=d@forward
 xx=d@right*c-d@up*s;yy=d@up*c+d@right*s;t=np.tan(np.deg2rad(fov)/2)
 uv=np.stack([.5-xx/(2*np.maximum(dep,.03)*t*asp),.5-yy/(2*np.maximum(dep,.03)*t)],axis=-1)
 return (uv,dep) if depth else uv

def linedist(uv,line):
 a,b=np.array(line)/[W,H];v=(b-a)*[asp,1];v/=np.linalg.norm(v);n=np.array([-v[1],v[0]])
 return ((uv-a)*[asp,1])@n

def pose(cam,key):
 return dict(geometryFrame='V33',eye=cam[:3].tolist(),yaw=float(cam[3]),el=float(cam[4]),fovDeg=float(cam[5]),rollDeg=float(cam[6]),dist=float(old['photos'][key]['originalRecord']['dist'] if key in old['photos'] else 6.972126480451307))

def shift(w,delta):return w+[delta,0,delta*slope]

lo=np.array([-18,.8,-40,-3.9,-.5,20,-5]*2+[15.22,.8,.5,1.25,-.35,25,-6]+[-12.])
hi=np.array([14.4,2.5,-1.0,-2.4,.25,115,5]*2+[25.0,2.7,7.92,2.8,.35,115,6]+[0.])
seed=[]
for key in keys[:2]:
 p=old['sharedSetoutDiagnostic']['fit']['shared_slide_diagnostic']['photos'][key]['pose'];seed+=p['eye']+[p['yaw'],p['el'],p['fovDeg'],p['rollDeg']]
seed+= [17.0,1.7,5.6,1.95,-.02,46,0,-8.76]
seed=np.array(seed)

def residual(p,fixed=None,weights=None,perturb=None):
 delta=p[-1] if fixed is None else fixed;out=[];weights=weights or {};noise=perturb or {}
 for i,key in enumerate(keys[:2]):
  cam=p[i*7:(i+1)*7]
  out.extend(((proj(cam,shift(gate_front,delta))-UVgate[key])*[asp,1]).ravel())
  rw=weights.get('roof',1.)
  if i==0:
   out.extend((((proj(cam,roof[[0,2]])-UVroof[key])*[asp,1])*rw).ravel())
   for line,world in lines39:out.extend(linedist(proj(cam,world),line)*rw)
   out.extend((((proj(cam,base39[0])-base39[1])*[asp,1])*.5).ravel())
  else:
   out.extend((((proj(cam,roof)-UVroof[key])*[asp,1])*rw).ravel())
   out.extend((((proj(cam,base43[0])-base43[1])*[asp,1])*.8).ravel())
 cam=p[14:21]
 target=UVgate71+np.asarray(noise.get('gate71',np.zeros((3,2))))/[W,H]
 out.extend(((proj(cam,shift(gate71,delta))-target)*[asp,1]).ravel())
 out.extend(linedist(proj(cam,shift(near_right_edge71,delta)),line_near71)*weights.get('nearline',1.))
 # The source near post bottom is cropped, rather than an observed base.
 near_base=proj(cam,shift(np.array([[15.155,0,.617754]]),delta))[0]
 out.append(max(0,1.0-near_base[1])*.5)
 out.extend(linedist(proj(cam,corner71),line_corner71)*weights.get('corner',1.))
 out.extend(((proj(cam,canopy71)-UVcanopy71)*[asp,1]*weights.get('canopy',1.)).ravel())
 for i,key in enumerate(keys):
  cam=p[i*7:(i+1)*7]
  ww=np.concatenate([shift(gate_front,delta),roof]) if i<2 else np.concatenate([shift(gate71,delta),corner71,canopy71])
  _,dd=proj(cam,ww,True);out.extend(np.maximum(.2-dd,0)*.1)
 return np.array(out)

def fit_case(label,fixed=None,start=None,weights=None,tries=4,noise=None):
 rng=np.random.default_rng(39);fits=[]
 for n in range(tries):
  s=np.array(seed if start is None else start)
  if n:s+=rng.normal(0,[1.3,.15,1.8,.08,.025,5,.5]*3+[1.0])
  s=np.clip(s,lo+1e-5,hi-1e-5)
  q=least_squares(lambda p:residual(p,fixed,weights,noise),s,bounds=(lo,hi),max_nfev=900,loss='soft_l1',f_scale=.018)
  fits.append(q)
 q=min(fits,key=lambda q:np.mean(residual(q.x,fixed,weights,noise)**2));p=q.x;delta=float(p[-1] if fixed is None else fixed)
 result=dict(label=label,gateSlideX=delta,gateSlideZ=delta*slope,rmsPerCoordinatePixels=float(np.sqrt(np.mean(residual(p,fixed,weights,noise)**2))*H),activeBounds=[i for i in range(len(p)) if min(abs(p[i]-lo[i]),abs(p[i]-hi[i]))<.001],clearOpening=[[10.975+delta,.7293+delta*slope],[14.975+delta,.457754+delta*slope]],photos={})
 for i,key in enumerate(keys):
  cam=p[i*7:(i+1)*7];row={'candidatePose':pose(cam,key)}
  if i<2:
   row['gateProjectedPixels']=(proj(cam,shift(gate_front,delta))*[W,H]).tolist();row['gateErrorsPixels']=((proj(cam,shift(gate_front,delta))-UVgate[key])*[W,H]).tolist();row['roofProjectedPixels']=(proj(cam,roof)*[W,H]).tolist()
  else:
   row.update(gateProjectedPixels=(proj(cam,shift(gate71,delta))*[W,H]).tolist(),gateErrorsPixels=((proj(cam,shift(gate71,delta))-UVgate71)*[W,H]).tolist(),nearEdgeProjectedPixels=(proj(cam,shift(near_right_edge71,delta))*[W,H]).tolist(),cornerProjectedPixels=(proj(cam,corner71)*[W,H]).tolist(),canopyProjectedPixels=(proj(cam,canopy71)*[W,H]).tolist())
  result['photos'][key]=row
 return result,p

if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--quick',action='store_true');args=ap.parse_args()
 fits={};r,p=fit_case('three_view_shared_slide',tries=3 if args.quick else 10);fits['joint']=r
 r0,p0=fit_case('current_gate_all_cameras_refitted',fixed=0,tries=2 if args.quick else 5);fits['current']=r0
 profile={}
 for dx in [-12,-10,-9,-8,-7,-6,-4,-2,0]:
  rr,_=fit_case('fixed_gate_station_'+str(dx),fixed=dx,start=p,tries=1 if args.quick else 2);profile[str(dx)]=rr
 fits['profile']=profile
 fits['sensitivity']={}
 for label,weights in [('roof_half_weight',{'roof':.5}),('canopy71_half_weight',{'canopy':.5}),('nearline71_half_weight',{'nearline':.5})]:
  rr,_=fit_case(label,start=p,weights=weights,tries=1 if args.quick else 3);fits['sensitivity'][label]=rr
 Path('tools/pass13_gate_three_view_fit.json').write_text(json.dumps(fits,indent=2)+'\n')
 print(json.dumps({k:({kk:vv for kk,vv in v.items() if kk not in ['photos']} if k in ['joint','current'] else {kk:{'deltaX':vv['gateSlideX'],'rms':vv['rmsPerCoordinatePixels'],'bounds':vv['activeBounds']} for kk,vv in v.items()}) for k,v in fits.items()},indent=2))
