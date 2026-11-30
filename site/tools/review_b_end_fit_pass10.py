# Read-only constrained fit of actual runtime B roof and tank vertices.
# First run review_b_end_runtime_pass10.cjs; outputs remain in task scratch.
import json,math,numpy as np
from scipy.optimize import least_squares
from pathlib import Path
r=json.load(open('./b-end-runtime-pass10.json'))
meshes={m['id']:m for m in r['meshes']}
def pts(ids):
 return np.unique(np.concatenate([np.array(meshes[i]['raw']).reshape(-1,6)[:,:3] for i in ids]),axis=0)
tank=pts(['tanks-body','tanks-rim']);base=pts(['V9-RT01-BASE-PHOTO-MASONRY']);lid=pts(['PHOTO-TANK-LIDS'])
def project(pose,world,aspect):
 x,y,z,yaw,el,fov,roll=pose;sy,cy=np.sin(yaw),np.cos(yaw);se,ce=np.sin(el),np.cos(el);c,s=np.cos(np.deg2rad(roll)),np.sin(np.deg2rad(roll));d=np.asarray(world)-[x,y,z]
 right=np.array([cy,0,-sy]);up=np.array([-sy*se,ce,-cy*se]);forward=np.array([-sy*ce,-se,-cy*ce]);dep=d@forward;xx=d@right*c-d@up*s;yy=d@up*c+d@right*s;t=np.tan(np.deg2rad(fov)/2);dep=np.maximum(dep,.05)
 return np.stack([.5-xx/(2*dep*t*aspect),.5-yy/(2*dep*t)],axis=-1)
def bbox(p,w,a):
 uv=project(p,w,a);return np.r_[uv.min(axis=0),uv.max(axis=0)]
def point(label,world,pixels,weight=1):return dict(label=label,world=world,pixels=pixels,weight=weight)
sets={
'p_0518_0057':dict(size=[2560,1182],points=[point('near main high-forest roof tip',[14.55,4.46,7.55],[1165,85]),point('far main low-courtyard roof tip',[22.30,3.60,7.55],[1745,500]),point('canopy outer front corner',[11.6,2.91,11.49],[448,507]),point('canopy inner front corner',[15.2,3.19,11.49],[855,475])],tankBox=[1885,577,2335,940],baseBox=[1810,890,2420,1060],bounds=([2,.65,-10,-3.2,-.7,25,-6],[14.8,2.8,7.5,-1.3,.4,110,6]),holdout=[point('near forest pier bottom',[15.0,.11,7.99],[1240,1000]),point('far courtyard pier bottom',[21.85,.11,7.99],[1715,900])]),
'p_0518_0053':dict(size=[2560,1182],points=[point('near low courtyard roof tip',[22.30,3.60,7.55],[1072,315]),point('far high forest roof tip',[14.55,4.46,7.55],[333,395]),point('far courtyard long roof tip',[22.30,3.60,36.95],[2190,683]),point('near courtyard wall floor corner',[21.85,.11,8],[1045,1025]),point('far forest wall floor corner',[15,.11,8],[378,976])],tankBox=[-100,614,385,1086],baseBox=[-100,1030,450,1182],bounds=([22.4,.65,-15,1.4,-.7,20,-6],[45,3.2,7.5,3.1,.4,110,6]),holdout=[])
}

# Active b is a screenshot-framed low-resolution copy of archived67.
def legacy67(p):return [p[0]*586/2560,6+p[1]*271/1182]
sets['b']=dict(size=[587,278],points=[point('near main high forest roof tip',[14.55,4.46,7.55],legacy67([1549,106])),point('far main low courtyard roof tip',[22.30,3.60,7.55],legacy67([1846,442])),point('canopy outer front corner',[11.6,2.91,11.49],legacy67([911,415])),point('canopy inner front corner',[15.2,3.19,11.49],legacy67([1157,393]))],tankBox=legacy67([2008,526])+legacy67([2365,803]),baseBox=legacy67([1955,773])+legacy67([2430,919]),bounds=([2,.65,-10,-3.2,-.7,25,-6],[14.8,2.8,7.5,-1.3,.4,110,6]),holdout=[point('near forest pier black plinth',[15.0,.11,7.99],legacy67([1552,825])),point('far courtyard pier black plinth',[21.85,.11,7.99],legacy67([1815,752]))])

results={};rng=np.random.default_rng(444)
for key,cfg in sets.items():
 W,H=cfg['size'];aspect=W/H;world=np.array([a['world'] for a in cfg['points']]);target=np.array([a['pixels'] for a in cfg['points']])/[W,H];lo,hi=map(np.array,cfg['bounds']);orig=r['photos'][key]['originalRecord'];seed=np.array(orig['eye']+[orig['yaw'],orig['el'],orig['fovDeg'],orig['rollDeg']]);seed=np.clip(seed,lo+1e-5,hi-1e-5)
 stages={}
 for mode in ['architecture','joint','joint_light']:
  def fun(p):
   q=project(p,world,aspect)-target;out=list((q*np.array([aspect,1])).ravel())
   if mode!='architecture':
    b=bbox(p,tank,aspect);btarget=np.array(cfg['tankBox'])/[W,H,W,H]
    # Left-clipped tank53 provides no minimum-X silhouette; fit the right edge and top/bottom.
    inds=[1,2,3] if key.endswith('0053') else [0,1,2,3]
    weight=1 if mode=='joint' else .35
    out+=list(((b-btarget)*[aspect,1,aspect,1])[inds]*weight)
   return np.array(out)
  fits=[]
  for start in [seed]+[np.clip(seed+rng.normal(0,[3,.5,3,.2,.12,10,2]),lo+1e-5,hi-1e-5) for i in range(25)]:
   f=least_squares(fun,start,bounds=(lo,hi),max_nfev=800,ftol=1e-12,xtol=1e-12,gtol=1e-12)
   fits.append(f)
  f=min(fits,key=lambda f:np.mean(fun(f.x)**2));p=f.x;pointuv=project(p,world,aspect);tankb=bbox(p,tank,aspect);baseb=bbox(p,base,aspect)
  stages[mode]={'pose':{'eye':p[:3].tolist(),'yaw':float(p[3]),'el':float(p[4]),'fovDeg':float(p[5]),'rollDeg':float(p[6]),'dist':orig['dist'],'geometryFrame':'V33'},'rmsAspectNormalized':float(np.sqrt(np.mean(fun(p)**2))),'architecturePixels':[{**a,'projectedPixels':uv*np.array([W,H]),'errorPixels':float(np.linalg.norm(uv*np.array([W,H])-a['pixels']))} for a,uv in zip(cfg['points'],pointuv)],'tankBoxPixels':tankb*np.array([W,H,W,H]),'baseBoxPixels':baseb*np.array([W,H,W,H]),'holdout':[dict(a,projectedPixels=project(p,np.array(a['world'])[None,:],aspect)[0]*[W,H]) for a in cfg['holdout']],'activeBounds':[i for i in range(7) if abs(p[i]-lo[i])<.001 or abs(p[i]-hi[i])<.001]}
 results[key]=dict(original=orig,fitTargets=cfg,stages=stages)
def convert(x):
 if isinstance(x,np.ndarray):return x.tolist()
 if isinstance(x,np.generic):return x.item()
 raise TypeError(type(x))
Path('./b-end-fit-pass10.json').write_text(json.dumps(results,default=convert,indent=2))
for key,c in results.items():
 print(key)
 for mode,s in c['stages'].items():print(mode,s['pose'],s['rmsAspectNormalized'],'tank',s['tankBoxPixels'],'archErr',[round(a['errorPixels']) for a in s['architecturePixels']],'holdout',[a['projectedPixels'] for a in s['holdout']],'bounds',s['activeBounds'])
