"""Read-only exact-source continuity and camera-rotation diagnostic for kitchen49/52.
Requires OpenCV, NumPy, SciPy. Original images and application state stay unchanged.
"""
import json,hashlib,pathlib,re,math,cv2,numpy as np
from scipy.optimize import least_squares
root=pathlib.Path(__file__).resolve().parents[1]
html=(root/'dist/index.html').read_text();raw=json.loads(re.search(r'<script id="hopePhotoCalibrationData" type="application/json">(.*?)</script>',html,re.S).group(1))['views']; rec={x['photoKey']:x for x in raw}
keys=['p_0515_0049','p_0515_0052'];imgs={}
for k in keys:
 p=root/'dist/assets/media'/f"{rec[k]['photoSha256']}.jpg";assert hashlib.sha256(p.read_bytes()).hexdigest()==rec[k]['photoSha256'];imgs[k]=cv2.imread(str(p))
a,b=[imgs[k] for k in keys];W,H=a.shape[1],a.shape[0];aspect=W/H
sift=cv2.SIFT_create(nfeatures=14000,contrastThreshold=.025,edgeThreshold=12);ka,da=sift.detectAndCompute(cv2.cvtColor(a,cv2.COLOR_BGR2GRAY),None);kb,db=sift.detectAndCompute(cv2.cvtColor(b,cv2.COLOR_BGR2GRAY),None)
pairs=cv2.BFMatcher().knnMatch(da,db,k=2);matches=[m for m,n in pairs if m.distance<.65*n.distance];pa=np.float32([ka[m.queryIdx].pt for m in matches]);pb=np.float32([kb[m.trainIdx].pt for m in matches]);matrix,selected=cv2.findHomography(pa,pb,cv2.RANSAC,4);inliers=[dict(source49=pa[i].tolist(),confirmedKitchen52=pb[i].tolist(),distance=matches[i].distance)for i in range(len(matches))if selected[i]]
# Duplicate orientation/scale keypoints at the same physical source pixels are not independent.
unique=[]
for v in inliers:
 if not any(np.linalg.norm(np.array(v['source49'])-x['source49'])<2 and np.linalg.norm(np.array(v['confirmedKitchen52'])-x['confirmedKitchen52'])<2 for x in unique):unique.append(v)
pose52=json.load(open(root/'tools/photo_refinements_pass11_20261117.json'))['p_0515_0052']['candidatePose'];e=np.array(pose52['eye'])
def axes(yaw,el):
 sy,cy=np.sin(yaw),np.cos(yaw);se,ce=np.sin(el),np.cos(el)
 return np.array([cy,0,-sy]),np.array([-sy*se,ce,-cy*se]),np.array([-sy*ce,-se,-cy*ce])
def project(p,pts):
 x,y,z,yaw,el,fov,roll=p;r,u,f=axes(yaw,el);d=np.asarray(pts)-[x,y,z];c,s=np.cos(np.deg2rad(roll)),np.sin(np.deg2rad(roll));dep=d@f;xx=d@r*c-d@u*s;yy=d@u*c+d@r*s;t=np.tan(np.deg2rad(fov)/2)
 return np.stack([.5-xx/(2*dep*t*aspect),.5-yy/(2*dep*t)],axis=-1)
def worldray(uv):
 r,u,f=axes(pose52['yaw'],pose52['el']);t=np.tan(np.deg2rad(pose52['fovDeg'])/2);x=(.5-uv[0])*2*t*aspect;y=(.5-uv[1])*2*t;c,s=np.cos(np.deg2rad(pose52['rollDeg'])),np.sin(np.deg2rad(pose52['rollDeg']));xx=x*c+y*s;yy=y*c-x*s;return e+10*(f+r*xx+u*yy)
# Pure-rotation hypothesis uses inlier rays only, without inventing a physical plant anchor.
pts=np.array([worldray(np.array(v['confirmedKitchen52'])/[W,H])for v in unique]);target=np.array([v['source49']for v in unique])/[W,H]
def fun(p):return ((project([*e,*p],pts)-target)*[aspect,1]).ravel()
fit=least_squares(fun,[pose52['yaw'],pose52['el'],pose52['fovDeg'],pose52['rollDeg']],bounds=([-math.pi,-1.3,10,-15],[math.pi,1.3,120,15]))
f=fit.x;free=dict(geometryFrame='V33',eye=e.tolist(),yaw=float(f[0]),el=float(f[1]),fovDeg=float(f[2]),rollDeg=float(f[3]),dist=rec['p_0515_0049']['dist'])
fit20=least_squares(fun,np.clip(f,[-math.pi,-1.3,20,-15],[math.pi,1.3,120,15]),bounds=([-math.pi,-1.3,20,-15],[math.pi,1.3,120,15]));f=fit20.x;constrained={**free,'yaw':float(f[0]),'el':float(f[1]),'fovDeg':float(f[2]),'rollDeg':float(f[3])}
out={'method':'StrictSIFT ratio.65 / RANSAC4px; unique inliers deduplicated at2px. Multiple plant clumps provide exact-source continuity to independently user-attributed kitchen52. Pure-rotation camera diagnostic transfers accepted52 image rays, not surveyed plant coordinates.','sourceSha256':{k:rec[k]['photoSha256']for k in keys},'ratioMatches':len(matches),'homographyInliers':len(inliers),'uniquePhysicalSourcePoints':len(unique),'inliers':unique,'homography49to52':matrix.tolist(),'cameraRotationDiagnostic':{'free':free,'freeRmsPixels':float(np.sqrt(np.mean(fun(fit.x)**2))*H),'reviewBound20':constrained,'bound20RmsPixels':float(np.sqrt(np.mean(fun(fit20.x)**2))*H),'limitations':'Pure rotation is a hypothesis; residual/parallax can reflect different cameraeye. Native whole-frame and physical clearances required; no camera or quality is automatically accepted.'},'originalRecord49':rec['p_0515_0049']}
(root/'tools/pass12_woodland_continuity.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:out[k]for k in ['ratioMatches','homographyInliers','uniquePhysicalSourcePoints','cameraRotationDiagnostic']},indent=2))
