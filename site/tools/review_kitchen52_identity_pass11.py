"""Read-only source-to-source SIFT review; originals are never modified.
Run with OpenCV and NumPy available, e.g. PYTHONPATH=<vision-deps> python3 tools/review_kitchen_identity_pass10.py.
A numerical homography is a diagnostic, not automatic physical identity proof.
"""
from pathlib import Path
import re,json,hashlib,math
import numpy as np
import cv2
ROOT=Path(__file__).resolve().parents[1]
cv2.setNumThreads(2)
html=(ROOT/'dist/index.html').read_text()
raw=json.loads(re.search(r'<script id="hopePhotoCalibrationData" type="application/json">(.*?)</script>',html,re.S)[1])['views']
records={r['photoKey']:r for r in raw}
KEYS=['p_0515_0052','wa27_0020','wa27_0021','wa27_0022','wa27_0023','wa27_0024','wa27_0026','wa27_0027','oct26_kitchen','oct26_kitchen_cooking','oct26_kitchen_flues','p_0518_0040','p_0518_0042','p_0518_0045']
IMAGES={}; hashes={}
for key in KEYS:
 sha=records[key]['photoSha256'];file=ROOT/'dist/assets/media'/f'{sha}.jpg';data=file.read_bytes();actual=hashlib.sha256(data).hexdigest();assert actual==sha
 im=cv2.imdecode(np.frombuffer(data,np.uint8),cv2.IMREAD_COLOR);scale=min(1,1536/max(im.shape[:2]));im=cv2.resize(im,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)
 IMAGES[key]=(im,scale);hashes[key]={'asset':str(file.relative_to(ROOT)),'sha256':actual,'originalRecord':records[key]}
POLYS={
 ('p_0515_0052','brick'):[[(0,.01),(.213,.18),(.206,1),(0,1)]],
 ('wa27_0022','brick'):[[(0,.255),(.35,.376),(.35,.53),(0,.54)],[(.35,.377),(.735,.345),(.735,.437),(.602,.443),(.596,.531),(.35,.53)],[(.89,.18),(1,.12),(1,.34),(.87,.39)]],
 ('wa27_0022','blue_leaf'):[[ (.73,.16),(1,0),(1,1),(.73,1)]],
 ('oct26_kitchen_cooking','brick'):[[(0,0),(1,0),(1,.40),(0,.40)]],
 ('oct26_kitchen_flues','brick'):[[(.02,.01),(.52,.01),(.52,.22),(.25,.46),(.05,.31)],[(.78,.48),(1,.32),(1,1),(.52,1),(.57,.75)]],
 ('wa27_0021','blue_leaf'):[[(.13,.49),(.37,.49),(.37,.84),(.13,.84)]],
}
features={}
def feature(key,region='all',contrast='clahe'):
 token=(key,region,contrast)
 if token in features:return features[token]
 im,scale=IMAGES[key];gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
 if contrast=='clahe':gray=cv2.createCLAHE(clipLimit=2.0,tileGridSize=(8,8)).apply(gray)
 mask=np.full(gray.shape,255,np.uint8)
 if (key,region) in POLYS:
  mask[:]=0
  for poly in POLYS[key,region]:cv2.fillPoly(mask,[np.array([[int(x*gray.shape[1]),int(y*gray.shape[0])]for x,y in poly],np.int32)],255)
 kp,desc=cv2.SIFT_create(nfeatures=10000,contrastThreshold=.02,edgeThreshold=12).detectAndCompute(gray,mask)
 features[token]=(kp,desc,mask,scale);return features[token]
def area(pts):
 return float(cv2.contourArea(cv2.convexHull(np.asarray(pts,np.float32)))) if len(pts)>=3 else 0.0
def match(a,b,ra='all',rb='all',ratio=.72,contrast='clahe'):
 ka,da,ma,sa=feature(a,ra,contrast);kb,db,mb,sb=feature(b,rb,contrast)
 out={'source':a,'target':b,'sourceRegion':ra,'targetRegion':rb,'contrast':contrast,'loweRatio':ratio,'sourceFeatures':len(ka),'targetFeatures':len(kb)}
 if da is None or db is None:return dict(out,mutualRatioMatches=0,inliers=0,accepted=False)
 bf=cv2.BFMatcher(cv2.NORM_L2);forward=bf.knnMatch(da,db,k=2);back=bf.knnMatch(db,da,k=2)
 rev={x.queryIdx:x.trainIdx for x,y in back if x.distance<ratio*y.distance};good=[x for x,y in forward if x.distance<ratio*y.distance and rev.get(x.trainIdx)==x.queryIdx]
 out['mutualRatioMatches']=len(good)
 if len(good)<4:return dict(out,inliers=0,accepted=False)
 pa=np.float32([ka[m.queryIdx].pt for m in good]);pb=np.float32([kb[m.trainIdx].pt for m in good]);H,inmask=cv2.findHomography(pa,pb,cv2.USAC_MAGSAC,4.0,maxIters=10000,confidence=.999)
 if H is None:return dict(out,inliers=0,accepted=False)
 ii=np.asarray(inmask).ravel().astype(bool);ia,ib=pa[ii],pb[ii];n=int(ii.sum());out['inliers']=n
 if n:
  projected=cv2.perspectiveTransform(ia.reshape(-1,1,2),H).reshape(-1,2);err=np.linalg.norm(projected-ib,axis=1)
  spreadA=area(ia)/max(1,np.count_nonzero(ma));spreadB=area(ib)/max(1,np.count_nonzero(mb));uniqueA=len(set(tuple(np.round(p/4).astype(int))for p in ia));uniqueB=len(set(tuple(np.round(p/4).astype(int))for p in ib))
  out.update(inlierRatio=n/len(good),medianReprojectionPx=float(np.median(err)),sourceSpread=spreadA,targetSpread=spreadB,uniqueSourceInliers=uniqueA,uniqueTargetInliers=uniqueB,homography=H.tolist(),inlierPairsOriginalPx=[{'source':(p/sa).tolist(),'target':(q/sb).tolist()}for p,q in zip(ia,ib)])
  out['accepted']=bool(n>=12 and uniqueA>=10 and uniqueB>=10 and n/len(good)>=.5 and spreadA>=.03 and spreadB>=.03)
 else:out['accepted']=False
 return out

results=[]
for target in ['wa27_0020','wa27_0021','wa27_0022','wa27_0023','wa27_0024','wa27_0026','wa27_0027','oct26_kitchen','p_0518_0040','p_0518_0042','p_0518_0045']:
 for ratio in [.65,.72,.82]:
  r=match('p_0515_0052',target,'brick','all',ratio);results.append(r);print(target,ratio,'matches',r['mutualRatioMatches'],'inliers',r['inliers'],'candidate',r['accepted'],flush=True)
report={'date':'2026-11-17','source':'p_0515_0052','sourceMaskNormalized':POLYS['p_0515_0052','brick'],'method':'Source wall-only masked SIFT/CLAHE, mutual Lowe ratio, MAGSAC4px; no vegetation features accepted. Positive identity needs spatially coherent distinctive masonry matches and visual confirmation.','sourceFilesAndExactRawRecords':hashes,'results':results,'appChanged':False,'originalBytesChanged':False}
(ROOT/'tools/pass11_kitchen52_feature_matches.json').write_text(json.dumps(report,indent=2)+'\n')
