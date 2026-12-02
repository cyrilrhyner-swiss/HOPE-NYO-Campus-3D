"""Read-only planar facade diagnostic, conditional on inherited outer bay."""
from pathlib import Path
import json,numpy as np
from scipy.optimize import least_squares
ROOT=Path(__file__).resolve().parent.parent
rt=json.load(open(Path('./pass13_office_facade_runtime.json')))
old=json.load(open(ROOT/'tools/pass9_office_tank_diagnostic.json'))
def homography(photo,world):
 A=[];b=[]
 for(u,v),(x,y)in zip(photo,world):A.extend([[u,v,1,0,0,0,-x*u,-x*v],[0,0,0,u,v,1,-y*u,-y*v]]);b.extend([x,y])
 return np.r_[np.linalg.solve(A,b),1].reshape(3,3)
def rectify(M,p):
 q=M@[*p,1];return(q[:2]/q[2]).tolist()
# Coplanar rear porch face only; the end return and front pier are excluded.
outerPhoto=[[182,145],[167,270],[329,135],[330,331]]
outerWorld=[[37.312,3.889919],[37.312,.135],[33.853,3.889919],[33.853,.135]]
M=homography(outerPhoto,outerWorld)
marks=[('windowNearTop',[199,200]),('windowFarTop',[248,203]),('windowNearBase',[194,245]),('windowFarBase',[245,256]),('doorNearTop',[277,209]),('doorFarTop',[325,211]),('doorNearBase',[276,306]),('doorFarBase',[329,328]),('lampCentre',[257,159])]
rows=[dict(name=n,sourcePixels=p,rectifiedZY=rectify(M,p)) for n,p in marks]
# Independent October window-plane ratio check: explicitly conditioned on the
# inherited current window aperture. This cannot verify its absolute dimensions.
OM=homography([[783,868],[958,866],[796,1030],[981,1032]],[[36.9,2.38],[35.67,2.38],[36.9,1.03],[35.67,1.03]])
octMarks=[('doorNearTop',[1046,867]),('doorFarTop',[1174,861]),('doorNearBase',[1105,1154]),('lampCentre',[955,726])]
octRows=[dict(name=n,sourcePixels=p,conditionalZY=rectify(OM,p)) for n,p in octMarks]
T=[]
for m in rt['oct26_office_tank']['parts']:
 if m['id']in['tanks-body','tanks-rim']:
  p=np.array(m['raw']).reshape(-1,6)[:,:3];T.extend(p[(p[:,0]>54)&(p[:,2]>38)].tolist())
T=np.unique(T,axis=0)
def project(P,v,aspect=.75):
 sy,cy,se,ce=np.sin(v[3]),np.cos(v[3]),np.sin(v[4]),np.cos(v[4]);d=np.asarray(P)-v[:3];c,s=np.cos(np.deg2rad(v[6])),np.sin(np.deg2rad(v[6]));x=d@np.array([cy,0,-sy]);y=d@np.array([-sy*se,ce,-cy*se]);z=d@np.array([-sy*ce,-se,-cy*ce]);xx=x*c-y*s;yy=y*c+x*s;t=np.tan(np.deg2rad(v[5])/2)
 return np.stack([.5-xx/(2*z*t*aspect),.5-yy/(2*z*t)],axis=-1)
def bbox(q):return np.r_[q.min(0),q.max(0)]
names=['nearRoofCorner','nearGreenReturnUpper','nearGreenReturnPlinthTop','V12WindowRightTop','V12WindowRightBottom','V12WindowLeftTopHoldout','V12WindowLeftBottomHoldout'];P=np.array([old['worldLandmarksV33'][n] for n in names]);S=np.array([old['sourceLandmarksApproxPx'][n] for n in names])/[1200,1600];B=np.array(old['newEvidence']['sourceTankBBoxUV']);P[1:3,2]=37.5
lo=np.array([46,.8,35.5,-2.2,-.85,45,-5]);hi=np.array([52.1,2.4,42.5,-1,.2,120,5]);seed=np.array([49.884676,2.2064,37.7153,-1.64806,-.0964,95.008,2.95]);studies=[]
for label,shiftZ,head in [('fixedApertures',0,0),('conditionalMayProposal',-.30,-.15)]:
 Q=P.copy();Q[3:,2]+=shiftZ;Q[[3,5],1]+=head
 def fun(v):
  r=list(((project(Q,v)-S)*[.75,1]).ravel());r.extend((bbox(project(T,v))-B)*[.75,1,.75,1]);q=project([[52.083709,4.46,z]for z in[37.95,35,30]],v);line=np.array(old['sourceLandmarksApproxPx']['longRoofEaveLine'])/[1200,1600];d=(line[1]-line[0])*[.75,1];n=np.array([-d[1],d[0]])/np.linalg.norm(d);r.extend(((q-line[0])*[.75,1])@n);return np.array(r)
 seeds=[seed,seed+np.array([.5,-.3,-.7,0,0,-10,0])]
 fits=[least_squares(fun,np.clip(v,lo+1e-8,hi-1e-8),bounds=(lo,hi),max_nfev=1400)for v in seeds];r=min(fits,key=lambda r:r.fun@r.fun);v=r.x
 studies.append(dict(label=label,diagnosticOnly=True,apertureShiftZ=shiftZ,headDelta=head,pose=dict(geometryFrame='V33',eye=v[:3].tolist(),yaw=v[3],el=v[4],fovDeg=v[5],rollDeg=v[6],dist=6.0201744160779915),weightedRmsPixels=float(np.sqrt(np.mean(r.fun*r.fun))*1600),tankBBox=bbox(project(T,v)).tolist(),tankErrorPixels=((bbox(project(T,v))-B)*[1200,1600,1200,1600]).tolist(),anchorErrorPixels=((project(Q,v)-S)*[1200,1600]).tolist(),activeBounds=[i for i in range(7)if min(abs(v[i]-lo[i]),abs(v[i]-hi[i]))<.001]))
out=dict(method='Manual planar rectification of the May office rear face; independent October window-plane proportion check. No facade, tank, roof or camera installation.',sources={'office':'c75cadc1d9a4678424ff90ac60720b8014062283c892313b92c4d4293d0ff24b','oct26_office_tank':'ebd03b483ac24446e65895051df0b70318aa29f205d61a437194a1ab97347c98','wa27_0025':'23f96cfae56dc6ca2b2dca9f869bafe1b8b49c5ee61831078c0225356512c35d'},outerBaySource=outerPhoto,outerBayWorldZY=outerWorld,homography=M.tolist(),mayMarks=rows,octoberHomography=OM.tolist(),octoberConditionalMarks=octRows,studies=studies,limits=['May source is only464x347; corners are about2–4pixels uncertain and partially occluded.','Outer bay and roof height are inherited approximate model dimensions, not a user survey.','The October wall boundary is cropped/occluded, so its window-conditioned homography is not an independent absolute facade set-out.','The near mint pier has distinct outerZ37.5 and porch-innerZ37.312 edges; earlier diagnostics treated both as the latter.','The distant garden source confirms subject/sequence, but cannot resolve centimetre-scale opening changes.','Any repair to common aperture positions/heights must agree across these differently conditioned views.'])
Path(__file__).with_name('pass13_office_facade_review.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({'may':rows,'october':octRows,'studies':studies},indent=2))
