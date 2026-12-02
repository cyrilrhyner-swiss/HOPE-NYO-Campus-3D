import json,math,numpy as np,sys,tempfile
from pathlib import Path
from scipy.optimize import least_squares
p=json.load(open(sys.argv[1] if len(sys.argv)>1 else Path(tempfile.gettempdir())/'hope-pass10-video-runtime.json'))
part=next(x for x in p['parts'] if x['id']=='tanks-body');raw=np.array(part['raw']).reshape(-1,6)
# Actual visible body vertices belonging only to RT02, not the combined tanks.
tank=raw[(raw[:,0]>49.5)&(raw[:,0]<52.2)&(raw[:,2]>2.4)&(raw[:,2]<5.0),:3]
tank=np.unique(np.round(tank,7),axis=0)
pts=[([52.533709,2.767589,1.7],[194,169],'annexLowTop'),([52.533709,0,1.7],[194,279],'annexLowBase'),([38.01,0,5.35],[478,415],'near443Base'),([45.886862,0,5.529036],[155,348],'left43BBase'),([42.086862,0,4.529036],[369,340],'middle43FBase'),([36.653446,0,-.820416],[673,325],'right437Base'),([40.970195,0,.829036],[429,296],'far504Base')]
# Some smaller-tree identities are hypotheses, so retain their fits/holdouts separate.
sourceBox=np.array([200,203,270,278],float)
def project(P,v):
 E=v[:3];yaw,el,fov,roll=v[3:];sy,cy,se,ce=np.sin(yaw),np.cos(yaw),np.sin(el),np.cos(el);d=np.array(P)-E;r=np.deg2rad(roll);c,s=np.cos(r),np.sin(r)
 x=d@np.array([cy,0,-sy]);y=d@np.array([-sy*se,ce,-cy*se]);z=d@np.array([-sy*ce,-se,-cy*ce]);xx=x*c-y*s;yy=y*c+x*s;t=np.tan(np.deg2rad(fov)/2)
 return np.stack([(.5-xx/(2*z*t*16/9))*768,(.5-yy/(2*z*t))*432],axis=-1),z
lo=[28,.8,7,-1.8,-.4,35,-5];hi=[45,3,25,-.2,.4,100,5]
rawpose=p['currentPose'];seed=np.array([*rawpose['eye'],rawpose['yaw'],rawpose['el'],rawpose['fovDeg'],0]);factory=np.array([35,1.6,18,-.8198672644,-.04383521765,65,0])
def residual(v,ids,tw):
 out=[]
 for i in ids:
  q,z=project(pts[i][0],v);out.extend((q-np.array(pts[i][1]))*np.array([1,1]))
 q,z=project(tank,v);box=np.array([q[:,0].min(),q[:,1].min(),q[:,0].max(),q[:,1].max()]);out.extend((box-sourceBox)*tw)
 return out
studies=[]
for ids,tw in [([0,1,2],1),([0,1,2,3,5],1),([0,1,2,3,4,5,6],1),([0,1,2,3,4,5,6],.25),([2,3,4,5,6],1)]:
 for n,sd in [('raw',seed),('factory',factory)]:
  r=least_squares(lambda v:residual(v,ids,tw),sd,bounds=(lo,hi),max_nfev=1000,loss='soft_l1',f_scale=15)
  q,z=project(tank,r.x);box=[q[:,0].min(),q[:,1].min(),q[:,0].max(),q[:,1].max()]
  checks=[]
  for i,(P,source,name) in enumerate(pts):
   qq,zz=project(P,r.x);checks.append(dict(name=name,source=source,projected=qq.tolist(),errorPixels=(qq-np.array(source)).tolist(),fit=i in ids))
  studies.append(dict(seed=n,fitPointIds=ids,tankWeight=tw,eye=r.x[:3].tolist(),yaw=r.x[3],el=r.x[4],fovDeg=r.x[5],rollDeg=r.x[6],rmsPixels=float(np.sqrt(np.mean(np.array(residual(r.x,ids,tw))**2))),box=box,checks=checks))
print(json.dumps(studies,indent=2));json.dump(studies,open(sys.argv[2] if len(sys.argv)>2 else Path(tempfile.gettempdir())/'hope-pass10-video-fits.json','w'),indent=2)
