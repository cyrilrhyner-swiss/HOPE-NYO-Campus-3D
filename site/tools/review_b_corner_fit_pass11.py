# Current-geometry camera-only corner52 hypotheses. No app writes.
import json,math,numpy as np
from scipy.optimize import least_squares
from pathlib import Path
r=json.load(open('./b-corner-runtime-pass11.json'))
W,H=2560,1182;aspect=W/H

def project(p,world):
 x,y,z,yaw,el,fov,roll=p;sy,cy=np.sin(yaw),np.cos(yaw);se,ce=np.sin(el),np.cos(el);c,s=np.cos(np.deg2rad(roll)),np.sin(np.deg2rad(roll));d=np.asarray(world)-[x,y,z];right=np.array([cy,0,-sy]);up=np.array([-sy*se,ce,-cy*se]);forward=np.array([-sy*ce,-se,-cy*ce]);dep=d@forward;xx=d@right*c-d@up*s;yy=d@up*c+d@right*s;t=np.tan(np.deg2rad(fov)/2);dep=np.maximum(dep,.03)
 return np.stack([.5-xx/(2*dep*t*aspect),.5-yy/(2*dep*t)],axis=-1)
def linedist(uv,line):
 p0,p1=np.array(line)/[W,H];delta=(p1-p0)*[aspect,1];delta/=np.linalg.norm(delta);normal=np.array([-delta[1],delta[0]]);return ((uv-p0)*[aspect,1])@normal
# Right outer mint-pier edge, top/bottom of horizontal mint paint band and thin canopy post.
lines=[('west near corner', [[-11.64,y,45.11] for y in [.2,1.4,2.9]],[[559,0],[510,1182]],1),('west band top',[[-11.67,2.32,z] for z in [45.25,46,47]],[[0,51],[388,201]],.5),('west band bottom',[[-11.67,2.15,z] for z in [45.25,46,47]],[[0,109],[383,251]],.5)]
points=[('thin post top',[-11.57,2.63,43.98],[759,330]),('thin post ground',[-11.57,0,43.98],[734,1181])]
lo=np.array([-16,1.0,45.4,-.6,-.5,25,-6]);hi=np.array([-11.8,2.4,54.5,.8,.5,110,6]);seed=np.array([-13.15,1.27,48.5,.1,0,70,0]);rng=np.random.default_rng(52);out={}
for hyp,roof in [('main-roof-corner',[-11.97,3.21,44.78]),('canopy-corner',[-11.92,2.63,43.85])]:
 target=[('visible blue fascia tip',roof,[980,330])]+points
 def fun(p):
  q=[]
  for name,w,t in target:q.extend(((project(p,[w])[0]-np.array(t)/[W,H])*[aspect,1]).tolist())
  for name,w,line,weight in lines:q.extend((linedist(project(p,w),line)*weight).tolist())
  return np.array(q)
 fits=[]
 for start in [seed]+[np.clip(seed+rng.normal(0,[.7,.3,2,.15,.1,15,2]),lo+1e-5,hi-1e-5) for i in range(30)]:
  f=least_squares(fun,start,bounds=(lo,hi),max_nfev=600);fits.append(f)
 f=min(fits,key=lambda f:np.mean(fun(f.x)**2));p=f.x
 out[hyp]={'pose':dict(eye=p[:3].tolist(),yaw=float(p[3]),el=float(p[4]),fovDeg=float(p[5]),rollDeg=float(p[6]),dist=r['photos']['p_0515_0052']['originalRecord']['dist'],geometryFrame='V33'),'points':[dict(name=name,world=w,target=t,projected=(project(p,[w])[0]*[W,H]).tolist()) for name,w,t in target],'lines':[dict(name=name,source=line,rmsPixels=float(np.sqrt(np.mean(linedist(project(p,w),line)**2))*H)) for name,w,line,weight in lines],'rmsPixels':float(np.sqrt(np.mean(fun(p)**2))*H),'activeBounds':[i for i in range(7) if min(abs(p[i]-lo[i]),abs(p[i]-hi[i]))<.001]}
print(json.dumps(out,indent=2));Path('./b-corner-fit-pass11.json').write_text(json.dumps(out,indent=2)+'\n')
