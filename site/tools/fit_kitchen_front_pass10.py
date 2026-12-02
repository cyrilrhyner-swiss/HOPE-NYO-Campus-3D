# Read-only numeric camera diagnostic; manual approximate anchors, no app mutation.
import math,json,numpy as np
from scipy.optimize import least_squares
from pathlib import Path
root=Path(__file__).resolve().parent.parent
seed=json.load(open(root/'tools/photo_refinements_pass7_20261116.json'))['wa27_0021']['candidatePose']
pts=[
 ('windowR_head',[-8.38,1.92,45.085],[194,1004],1),
 ('windowR_sill',[-8.38,1.05,45.085],[205,1388],1),
 ('door_left_head',[-6.72,2.15,45.18],[405,1040],1),
 ('door_right_head',[-4.92,2.15,45.18],[593,1086],1),
 ('middle_post_top',[-6.6,2.63,43.98],[559,839],1),
 ('far_post_top',[-1.47,2.63,43.98],[845,1016],1),
 ('far_post_base',[-1.47,0,43.98],[844,1322],1),
 ('canopy_far_outer',[-1.12,2.63,43.85],[907,1040],.7)
]
hold=[('main_roof_far_front',[-1.07,2.95,44.78],[797,874])]
def project(P,x):
 ex,ey,ez,yaw,el,fov,roll=x;sy,cy,se,ce=math.sin(yaw),math.cos(yaw),math.sin(el),math.cos(el);rr=math.radians(roll);c,s=math.cos(rr),math.sin(rr);d=np.asarray(P)-np.array([ex,ey,ez]);right=np.array([cy,0,-sy]);up=np.array([-sy*se,ce,-cy*se]);forward=np.array([-sy*ce,-se,-cy*ce]);z=d@forward;xx=(d@right)*c-(d@up)*s;yy=(d@up)*c+(d@right)*s;t=math.tan(math.radians(fov)/2)
 if z<.05:return np.array([1e5,1e5])
 return np.array([(0.5-xx/(2*z*t*.75))*1536,(.5-yy/(2*z*t))*2048])
def fun(x):return np.concatenate([(project(P,x)-uv)*math.sqrt(w) for n,P,uv,w in pts])
lo=[-20,1.2,32,math.radians(-150),math.radians(-25),35,-8];hi=[-6.8,2.2,44.5,math.radians(-70),math.radians(15),120,8]
seeds=[[*seed['eye'],seed['yaw'],seed['el'],seed['fovDeg'],0],[-14,1.8,37,math.radians(-112),-.1,60,0],[-8,1.8,43,math.radians(-110),-.1,110,0]]
results=[]
for ss in seeds:
 q=least_squares(fun,ss,bounds=(lo,hi),loss='soft_l1',f_scale=20,max_nfev=2000)
 x=q.x;rms=float(np.sqrt(np.mean(fun(x)**2)));out={'pose':{'geometryFrame':'V33','eye':x[:3].tolist(),'yaw':x[3],'el':x[4],'fovDeg':x[5],'rollDeg':x[6],'dist':seed['dist']},'rmsPxPerCoordinate':rms,'activeBounds':q.active_mask.tolist(),'fit':[{'name':n,'world':P,'sourcePx':uv,'projectedPx':project(P,x).tolist()} for n,P,uv,w in pts],'holdouts':[{'name':n,'world':P,'sourcePx':uv,'projectedPx':project(P,x).tolist()} for n,P,uv in hold]};results.append(out)
(root/'tools/pass10_kitchen_front_camera_trials.json').write_text(json.dumps(results,indent=2)+'\n');print(json.dumps({'status':'unaccepted camera-only diagnostic','candidates':len(results),'output':'tools/pass10_kitchen_front_camera_trials.json'}))
