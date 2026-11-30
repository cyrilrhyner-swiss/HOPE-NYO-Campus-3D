"""Read-only camera49: near post, visible pipe tip, wall exclusion and distant B holdouts."""
import json,math,pathlib,numpy as np
from scipy.optimize import least_squares
root=pathlib.Path(__file__).resolve().parents[1];W,H=2560,1182;A=W/H
record=json.load(open(root/'tools/pass12_woodland_continuity.json'))['originalRecord49']
def project(p,world):
 x,y,z,yaw,el,fov,roll=p;sy,cy=np.sin(yaw),np.cos(yaw);se,ce=np.sin(el),np.cos(el);c,s=np.cos(np.deg2rad(roll)),np.sin(np.deg2rad(roll));d=np.asarray(world)-[x,y,z];r=np.array([cy,0,-sy]);u=np.array([-sy*se,ce,-cy*se]);f=np.array([-sy*ce,-se,-cy*ce]);dep=d@f;xx=d@r*c-d@u*s;yy=d@u*c+d@r*s;t=np.tan(np.deg2rad(fov)/2)
 return np.stack([.5-xx/(2*np.maximum(dep,.03)*t*A),.5-yy/(2*np.maximum(dep,.03)*t)],axis=-1)
# Current physical thin front-west canopy support from full initialized runtime.
post=np.array([[-11.57,y,43.98]for y in [.1,1.3,2.6]])
section=np.array([[x,1.3,z]for x in[-11.602335,-11.537664]for z in[43.946,44.014]])
postline=np.array([[800,0],[773,1182]])/[W,H];v=(postline[1]-postline[0])*[A,1];v/=np.linalg.norm(v);n=np.array([-v[1],v[0]])
corner=np.array([[-11.64,y,45.11]for y in [.2,1.3,2.9]])
pipe=[-11.92,2.66,43.85]
# These distant entry-end B points are soft architectural checks, not vegetation matches.
bpoints=[('main high roof near-end corner',[14.55,4.46,7.55],[600,452]),('lower canopy near-end corner',[11.6,2.91,11.49],[640,521])]
lo=np.array([-16,.8,43.2,-1.9,-.5,20,-7]);hi=np.array([-11.85,2.5,49,.0,.5,110,7]);seed=np.array([-12.7,1.5,44.5,-1.2,.02,60,0]);rng=np.random.default_rng(49);out={}
for method,bweight in [('near-physical-plus-distant-context',.65),('near-physical-only',0)]:
 def fun(p):
  q=[];uv=project(p,post);q.extend((((uv-postline[0])*[A,1])@n).tolist());u=project(p,section);width=u[:,0].max()-u[:,0].min();q.append((width-68/W)*A*2)
  q.extend(((project(p,[pipe])[0]-[1134/W,0])*[A,1]*.65).tolist())
  # The near brick/mint wall is outside photo49, unlike52. Enforce only left exclusion.
  uv=project(p,corner);q.extend((np.maximum(uv[:,0]+.015,0)*A).tolist())
  for name,w,t in bpoints:q.extend(((project(p,[w])[0]-np.array(t)/[W,H])*[A,1]*bweight).tolist())
  return np.array(q)
 fs=[]
 for start in [seed]+[np.clip(seed+rng.normal(0,[.8,.3,1,.2,.08,12,1.5]),lo+1e-4,hi-1e-4)for _ in range(22)]:
  f=least_squares(fun,start,bounds=(lo,hi),max_nfev=900);fs.append(f)
 f=min(fs,key=lambda f:np.mean(fun(f.x)**2));p=f.x
 out[method]={'candidatePose':dict(geometryFrame='V33',eye=p[:3].tolist(),yaw=float(p[3]),el=float(p[4]),fovDeg=float(p[5]),rollDeg=float(p[6]),dist=record['dist']),'rmsPixels':float(np.sqrt(np.mean(fun(p)**2))*H),'postProjectedPixels':(project(p,post)*[W,H]).tolist(),'postWidthPixels':float(np.ptp(project(p,section)[:,0])*W),'pipeProjectedPixels':(project(p,[pipe])[0]*[W,H]).tolist(),'cornerProjectedPixels':(project(p,corner)*[W,H]).tolist(),'BcontextHoldouts':[dict(name=name,world=w,target=t,projected=(project(p,[w])[0]*[W,H]).tolist())for name,w,t in bpoints],'boundsHit':[i for i in range(7)if min(abs(p[i]-lo[i]),abs(p[i]-hi[i]))<.001],'limits':['Near pipe level/fittings are approximate current geometry.','Distant B corner identification remains an approximate architectural holdout; native whole-frame review required.','Wall exclusion prevents inheriting the rejected near-wall composition from camera52.']}
(root/'tools/pass12_woodland49_fit.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
