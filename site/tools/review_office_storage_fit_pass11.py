"""Read-only fixed geometry fits; source pixel observations are approximate."""
import json, math, numpy as np
from pathlib import Path
from scipy.optimize import least_squares
ROOT=Path(__file__).resolve().parent.parent
rt=json.load(open('./pass11-office-storage-runtime.json'))
def project(P,v,aspect):
 E=v[:3];yaw,el,fov,roll=v[3:];sy,cy,se,ce=np.sin(yaw),np.cos(yaw),np.sin(el),np.cos(el);d=np.asarray(P)-E;r=np.deg2rad(roll);c,s=np.cos(r),np.sin(r)
 x=d@np.array([cy,0,-sy]);y=d@np.array([-sy*se,ce,-cy*se]);z=d@np.array([-sy*ce,-se,-cy*ce]);xx=x*c-y*s;yy=y*c+x*s;t=np.tan(np.deg2rad(fov)/2)
 return np.stack([.5-xx/(2*z*t*aspect),.5-yy/(2*z*t)],axis=-1)
def tank(key,zlo,zhi):
 out=[]
 for m in rt[key]['parts']:
  if m['id'] not in ['tanks-body','tanks-rim']:continue
  a=np.array(m['raw']).reshape(-1,6)[:,:3];out.extend(a[(a[:,0]>49)&(a[:,2]>zlo)&(a[:,2]<zhi)].tolist())
 return np.unique(np.array(out),axis=0)
def box(T,v,aspect):
 q=project(T,v,aspect);return np.r_[q.min(0),q.max(0)]
def pose(v,dist):return dict(geometryFrame='V33',eye=v[:3].tolist(),yaw=float(v[3]),el=float(v[4]),fovDeg=float(v[5]),rollDeg=float(v[6]),dist=dist)
# Current source support mesh at actual fixed world coordinates. Source top is the
# pipe junction, bottom the ground-seated round pad. Retain it as an independent fit/holdout.
P=np.array([[52.183709,3.16,7.19],[52.183709,2.75,1.35],[52.533709,.13,6.84],[52.533709,3.006,6.84],[50.053709,2.655,6.505],[50.053709,-.118,6.505],[52.44671,2.88156,4.25],[52.44671,.13,4.25],[59.383709,3.58,8.55],[58.983709,.13,9.1]])
S=np.array([[330,95],[1112,397],[461,795],[447,206],[633,226],[648,1104],[910,376],[914,735],[303,445],[258,698]],float)/[1600,1200]
T=tank('oct26_storage_tank',2.4,5.0);B=np.array([.588,.345,.803,.685])
lo=np.array([43,.85,6.0,-1.6,-.5,35,-5]);hi=np.array([51.8,2.3,13,-.4,.4,115,5]);seeds=[np.array([49.1749048302,2.0798529312,7.7595250036,-.7764840426,.2418193574,89.76009099,3]),np.array([47.5,1.6,8.5,-1.12,-.1,70,0])]
rg=np.random.default_rng(11);seeds += [np.array([rg.uniform(46,50),rg.uniform(1.2,2),rg.uniform(7.4,10),rg.uniform(-1.3,-.6),rg.uniform(-.2,.2),rg.uniform(55,95),0]) for _ in range(5)]
out={'method':'Actual current body/rim silhouette, four roof/pier anchors, independent ground-seated collector support and mid-wall pier. No tank or model movement.','storage':[]}
for ids,tw,name in [([0,1,2,3],1,'prior_arch_tank'),([0,1,2,3,4,5],1,'support_joint'),([0,1,2,3,4,5,6,7],1,'support_midpier_joint'),([0,1,2,3,6,7],1,'midpier_joint'),([0,1,2,3,4,5],.3,'support_arch'),([0,1,2,3,4,5,8,9],1,'all_context'),([0,1,2,3,4,5,6,7,8,9],1,'all_context_midpier'),([0,1,2,3,8,9],1,'A_holdout_support')]:
 def fun(v):return np.r_[((project(P,v,4/3)[ids]-S[ids])*[4/3,1]).ravel(),(box(T,v,4/3)-B)*[4/3,1,4/3,1]*tw]
 rs=[least_squares(fun,np.clip(sd,lo+1e-8,hi-1e-8),bounds=(lo,hi),max_nfev=1600) for sd in seeds];r=min(rs,key=lambda r:r.fun@r.fun);Q=project(P,r.x,4/3);bb=box(T,r.x,4/3)
 out['storage'].append({'name':name,'pose':pose(r.x,6.848539990392111),'weightedRmsPixels':float(np.sqrt(np.mean(r.fun*r.fun))*1200),'projectedTankBBox':bb.tolist(),'sourceTankBBox':B.tolist(),'tankBBoxErrorPixels':((bb-B)*[1600,1200,1600,1200]).tolist(),'sourceAnchors':S.tolist(),'projectedAnchors':Q.tolist(),'anchorErrorPixels':((Q-S)*[1600,1200]).tolist(),'fitIds':ids,'activeBounds':[i for i in range(7) if min(abs(r.x[i]-lo[i]),abs(r.x[i]-hi[i]))<.001]})
Path('./pass11-storage-fits.json').write_text(json.dumps(out,indent=2))
for r in out['storage']:print(r['name'],r['pose'],'RMS',r['weightedRmsPixels'],'tank',r['tankBBoxErrorPixels'],'postholdout',r['anchorErrorPixels'][4:6])
