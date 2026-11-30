"""Shared RT03 set-out diagnostic only. Never mutates model geometry."""
import json,numpy as np
from pathlib import Path
from scipy.optimize import least_squares
ROOT=Path(__file__).resolve().parent.parent
rt=json.load(open('./pass11-office-storage-runtime.json'))
a=json.load(open(ROOT/'tools/pass10_a_end_review.json'))
prior=json.load(open(ROOT/'tools/pass7_storage_and_a_end_review.json'))['aGardenEndReview']['trialStudy']
o=json.load(open(ROOT/'tools/pass9_office_tank_diagnostic.json'))
T=[]
for m in rt['oct26_office_tank']['parts']:
 if m['id'] in ['tanks-body','tanks-rim']:
  v=np.array(m['raw']).reshape(-1,6)[:,:3];T.extend(v[(v[:,0]>54)&(v[:,2]>38)].tolist())
T=np.unique(np.array(T),axis=0)
def arr(p):return np.array([*p['eye'],p['yaw'],p['el'],p['fovDeg'],p.get('rollDeg',0)])
def project(P,v,asp):
 sy,cy,se,ce=np.sin(v[3]),np.cos(v[3]),np.sin(v[4]),np.cos(v[4]);d=np.asarray(P)-v[:3];c,s=np.cos(np.deg2rad(v[6])),np.sin(np.deg2rad(v[6]));x=d@np.array([cy,0,-sy]);y=d@np.array([-sy*se,ce,-cy*se]);z=d@np.array([-sy*ce,-se,-cy*ce]);xx=x*c-y*s;yy=y*c+x*s;t=np.tan(np.deg2rad(v[5])/2)
 return np.stack([.5-xx/(2*z*t*asp),.5-yy/(2*z*t)],axis=-1)
def bbox(q):return np.r_[q.min(0),q.max(0)]
def aline(k,p,delta=0):
 q=project(np.array([[59.383709,3.52+delta,z] for z in [10,18,26,34,37.95]]),p,2560/1182);line=np.array(a['study']['sourceRoofLines'][k]);d=(line[1]-line[0])*[2560/1182,1];n=np.array([-d[1],d[0]])/np.linalg.norm(d);return ((q-line[0])*[2560/1182,1])@n
Ps={k:np.array([p['world'] for p in prior[k]['points']]) for k in ['66','69']};Ss={k:np.array([p['photo'] for p in prior[k]['points']]) for k in ['66','69']}
OP=np.array(list(o['worldLandmarksV33'].values())[:0])
names=['nearRoofCorner','nearGreenReturnUpper','nearGreenReturnPlinthTop','V12WindowRightTop','V12WindowRightBottom','V12WindowLeftTopHoldout','V12WindowLeftBottomHoldout'];OP=np.array([o['worldLandmarksV33'][n] for n in names]);OS=np.array([o['sourceLandmarksApproxPx'][n] for n in names])/[1200,1600];OB=np.array(o['newEvidence']['sourceTankBBoxUV'])
loA=np.array([60,1.05,38.1,.2,-.35,25,-6]);hiA=np.array([75,2.6,50,1.4,.2,100,6]);loO=np.array([45,.8,37.55,-2.3,-.85,55,-5]);hiO=np.array([52.1,2.4,42.5,-1,.2,120,5])
seeds=[arr(a['candidates']['p_0518_00'+k]['candidatePose']) for k in ['66','69']]+[arr(o['unacceptedDiagnosticFits']['balanced']['pose'])]
base=np.r_[*seeds,0,0,0]
def fun(v,movable,roof):
 tx,tz=v[21:23] if movable else [0,0];dy=v[23] if roof else 0;TT=T+[tx,0,tz];r=[]
 for i,k in enumerate(['66','69']):
  p=v[i*7:i*7+7];r.extend(((project(Ps[k],p,2560/1182)-Ss[k])*[2560/1182,1]).ravel());r.extend((project(TT,p,2560/1182).min(0)-a['study']['sourceTankMin'][k])*[2560/1182,1]);r.extend(aline(k,p,dy))
 p=v[14:21];r.extend(((project(OP,p,.75)-OS)*[.75,1]).ravel());r.extend((bbox(project(TT,p,.75))-OB)*[.75,1,.75,1]);q=project(np.array([[52.083709,4.46,z] for z in [37.95,35,30]]),p,.75);line=np.array(o['sourceLandmarksApproxPx']['longRoofEaveLine'])/[1200,1600];d=(line[1]-line[0])*[.75,1];n=np.array([-d[1],d[0]])/np.linalg.norm(d);r.extend(((q-line[0])*[.75,1])@n)
 if not movable:r.extend(v[21:23]*100)
 if not roof:r.append(v[23]*100)
 return np.array(r)
out={'method':'Joint office and A66/A69 current actual mesh diagnostic; camera variables independent, RT03offset shared. No modelmutation or candidate installation.','studies':[]}
for movable,roof in [(False,False),(True,False),(False,True),(True,True)]:
 rs=[least_squares(fun,base,bounds=(np.r_[loA,loA,loO,-2,-2,-.3],np.r_[hiA,hiA,hiO,2,2,1.2]),args=(movable,roof),max_nfev=3000)]
 r=min(rs,key=lambda r:r.fun@r.fun);v=r.x;TT=T+[v[21] if movable else 0,0,v[22] if movable else 0];d={'allowTankDiagnostic':movable,'allowARoofDiagnostic':roof,'offsetXZ':v[21:23].tolist(),'oppositeEaveHeightOffset':float(v[23]),'rmsNormalized':float(np.sqrt(np.mean(r.fun*r.fun))),'poses':{},'officeTankBBox':bbox(project(TT,v[14:21],.75)).tolist(),'officeAnchorErrorsPx':((project(OP,v[14:21],.75)-OS)*[1200,1600]).tolist()}
 for i,k in enumerate(['66','69','office']):
  p=v[i*7:i*7+7];d['poses'][k]={'geometryFrame':'V33','eye':p[:3].tolist(),'yaw':p[3],'el':p[4],'fovDeg':p[5],'rollDeg':p[6]}
  if k!='office':d[k+'TankMinErrorPx']=((project(TT,p,2560/1182).min(0)-a['study']['sourceTankMin'][k])*[2560,1182]).tolist();d[k+'FasciaLineRmsPx']=float(np.sqrt(np.mean(aline(k,p,v[23] if roof else 0)**2))*1182)
 out['studies'].append(d)
Path('./pass11-office-rt03-joint.json').write_text(json.dumps(out,indent=2));
for d in out['studies']:print(d['allowTankDiagnostic'],d['allowARoofDiagnostic'],'offset',d['offsetXZ'],'roof',d['oppositeEaveHeightOffset'],'RMS',d['rmsNormalized'],'officeBbox',d['officeTankBBox'],'officepose',d['poses']['office'])
