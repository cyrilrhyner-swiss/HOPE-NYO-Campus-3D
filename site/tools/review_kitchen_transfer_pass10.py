"""Read-only, tentative planar camera transfer from an approximate accepted cooking view. No camera/default is installed."""
from pathlib import Path
import json,math,numpy as np,cv2
root=Path(__file__).resolve().parents[1]
p=json.loads((root/'tools/photo_refinements_next_20261116.json').read_text())['oct26_kitchen_cooking']['candidatePose'];report=json.loads((root/'tools/pass10_kitchen_feature_matches.json').read_text());r=next(r for r in report['results'] if r['source']=='wa27_0022' and r['target']=='oct26_kitchen_cooking' and r['loweRatio']==.72)
yaw,el=p['yaw'],p['el'];E=np.array(p['eye']);right=np.array([math.cos(yaw),0,-math.sin(yaw)]);up=np.array([-math.sin(yaw)*math.sin(el),math.cos(el),-math.cos(yaw)*math.sin(el)]);fwd=np.array([-math.sin(yaw)*math.cos(el),-math.sin(el),-math.cos(yaw)*math.cos(el)]);t=math.tan(math.radians(p['fovDeg'])/2);pts=[];source=[]
for q in r['inlierPairsOriginalPx']:
 u,v=np.array(q['target'])/[2048,1536];D=fwd+right*((.5-u)*2*t*4/3)+up*((.5-v)*2*t);P=E+((54.08-E[2])/D[2])*D;pts.append(P);source.append([1536-q['source'][0],q['source'][1]])
obj=np.array(pts,np.float64)-np.array([0,0,54.08]);img=np.array(source,np.float64);out=[]
for fov in np.arange(25,121,.5):
 f=2048/(2*math.tan(math.radians(fov)/2));K=np.array([[f,0,768],[0,f,1024],[0,0,1]],float)
 try:ret,rvecs,tvecs,errors=cv2.solvePnPGeneric(obj,img,K,np.zeros(5),flags=cv2.SOLVEPNP_IPPE)
 except cv2.error:continue
 for rv,tv in zip(rvecs,tvecs):
  R=cv2.Rodrigues(rv)[0];eye=(-R.T@tv).ravel()+np.array([0,0,54.08]);fw=R[2];e=math.asin(np.clip(-fw[1],-1,1));y=math.atan2(-fw[0],-fw[2]);rr=np.array([math.cos(y),0,-math.sin(y)]);uu=np.array([-math.sin(y)*math.sin(e),math.cos(e),-math.cos(y)*math.sin(e)]);roll=math.degrees(math.atan2(-R[0]@uu,R[0]@rr));projected=cv2.projectPoints(obj,rv,tv,K,np.zeros(5))[0].reshape(-1,2);rms=float(np.sqrt(np.mean(np.sum((projected-img)**2,axis=1))));positive=bool(np.all((R@obj.T+tv)[2]>0));inside=bool(-11.35<=eye[0]<=-1.68 and 45.35<=eye[2]<=53.85 and 1.2<=eye[1]<=2.2)
  
  if not np.isfinite(eye).all() or not np.isfinite(rms):continue
  out.append({'eye':eye.tolist(),'yaw':y,'el':e,'fovDeg':float(fov),'rollDeg':roll,'rmsPixels':rms,'positiveDepth':positive,'insideShellWithStandingEye':inside})
out.sort(key=lambda x:x['rmsPixels']);save={'basis':'Transfer strict14 source-to-source matches from the previously accepted approximate cooking camera onto modelednorthwallZ54.08; not independent survey','anchorPlaneLocal':obj.tolist(),'planeOriginV33':[0,0,54.08],'anchorWorldV33':np.array(pts).tolist(),'wa22SourcePixels':[[1536-x[0],x[1]]for x in img.tolist()],'bestAll':out[:5],'bestPhysical':[x for x in out if x['insideShellWithStandingEye'] and x['positiveDepth']][:10]}
(root/'tools/pass10_kitchen_transfer_camera.json').write_text(json.dumps(save,indent=2)+'\n');print(json.dumps(save,indent=2)[-12000:])
