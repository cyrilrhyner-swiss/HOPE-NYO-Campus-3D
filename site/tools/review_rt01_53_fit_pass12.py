# Read-only current-geometry camera study for the opposite B face and cropped RT01.
import json,numpy as np
from scipy.optimize import least_squares
from pathlib import Path
r=json.load(open('./rt01-views-runtime-pass12.json'));meshes={m['id']:m for m in r['meshes']};W,H=2560,1182;aspect=W/H
worldtank=np.unique(np.concatenate([np.asarray(meshes[k]['raw']).reshape(-1,6)[:,:3] for k in ['tanks-body','tanks-rim']]),axis=0)
def project(p,w):
 x,y,z,yaw,el,fov,roll=p;sy,cy=np.sin(yaw),np.cos(yaw);se,ce=np.sin(el),np.cos(el);co,si=np.cos(np.deg2rad(roll)),np.sin(np.deg2rad(roll));d=np.asarray(w)-[x,y,z]
 right=np.array([cy,0,-sy]);up=np.array([-sy*se,ce,-cy*se]);forward=np.array([-sy*ce,-se,-cy*ce]);depth=d@forward;xx=d@right*co-d@up*si;yy=d@up*co+d@right*si;t=np.tan(np.deg2rad(fov)/2);depth=np.maximum(depth,.05)
 return np.stack([.5-xx/(2*depth*t*aspect),.5-yy/(2*depth*t)],axis=-1)
def fenceZ(x):return .457754+(x-14.975)*(-5.697649-.457754)/(63.255161-14.975)
projectCartesian=project
def project(p,w):
 q=np.array(p);q[2]=fenceZ(q[0])+q[2];return projectCartesian(q,w)
def cartesian(p):
 q=np.array(p);q[2]=fenceZ(q[0])+q[2];return q
def box(p):
 u=project(p,worldtank);return np.r_[u.min(axis=0),u.max(axis=0)]
anchors=[
 ('near courtyard low roof tip',[22.30,3.60,7.55],[1072,315],1),
 ('far forest high roof tip',[14.55,4.46,7.55],[333,395],1),
 ('far courtyard long roof tip',[22.30,3.60,36.95],[2190,683],1),
 ('near courtyard wall floor corner',[21.85,.11,8],[1045,1025],1.5),
 ('far forest wall floor corner',[15,.11,8],[378,976],1.5),
 ('near fixed door jamb head',[21.905,2.295,12.24],[1469,674],1),
 ('far fixed door jamb head',[21.905,2.295,13.34],[1533,691],1),
 ('near fixed door jamb bottom',[21.905,.08,12.24],[1443,957],1),
 ('far fixed door jamb bottom',[21.905,.08,13.34],[1509,950],1),
]
lo=np.array([22.5,1.0,.5,1.7,-.7,25,-5]);hi=np.array([38,2.6,8.5,3.05,.4,110,5]);seed=np.array([29,1.4,1.5,2.56,-.1,45,-1]);rng=np.random.default_rng(53);out={}
for weight in [.5,1.0,1.5]:
 def fun(p):
  q=[]
  for name,w,t,ww in anchors:q.extend(((project(p,[w])[0]-np.array(t)/[W,H])*[aspect,1]*ww).tolist())
  b=box(p);target=np.array([-100,614,385,1086])/[W,H,W,H]
  q.extend(((b-target)*[aspect,1,aspect,1])[[1,2,3]]*weight)
  return np.array(q)
 fits=[]
 for st in [seed]+[np.clip(seed+rng.normal(0,[3,.3,1.5,.15,.1,10,2]),lo+1e-6,hi-1e-6) for _ in range(18)]:fits.append(least_squares(fun,st,bounds=(lo,hi),max_nfev=800))
 f=min(fits,key=lambda f:np.mean(fun(f.x)**2));p=f.x
 out[str(weight)]={'candidatePose':{'eye':cartesian(p)[:3].tolist(),'yaw':float(p[3]),'el':float(p[4]),'fovDeg':float(p[5]),'rollDeg':float(p[6]),'dist':r['photos']['p_0518_0053']['originalRecord']['dist'],'geometryFrame':'V33'},'rmsPixels':float(np.sqrt(np.mean(fun(p)**2))*H),'tankBoxPixels':(box(p)*[W,H,W,H]).tolist(),'anchors':[{'name':n,'world':w,'target':t,'projected':(project(p,[w])[0]*[W,H]).tolist(),'errorPixels':float(np.linalg.norm(project(p,[w])[0]*[W,H]-t))} for n,w,t,ww in anchors],'activeBounds':[i for i in range(7) if min(abs(p[i]-lo[i]),abs(p[i]-hi[i]))<.001]}
Path('./rt01-53-fit-pass12.json').write_text(json.dumps(out,indent=2)+'\n')
for k,v in out.items():print(k,v['candidatePose'],'RMS',v['rmsPixels'],'tank',v['tankBoxPixels'],'errors',[round(a['errorPixels']) for a in v['anchors']],'bounds',v['activeBounds'])
