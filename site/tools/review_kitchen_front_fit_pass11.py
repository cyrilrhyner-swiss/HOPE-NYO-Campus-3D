"""Read-only current-vertex kitchen21 camera/post diagnostic; no app edits."""
import json,math
import numpy as np
from scipy.optimize import least_squares
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
runtime=json.load(open(ROOT/'tools/pass11_kitchen_front_runtime.json'))
seed=runtime['cameras']['wa27_0021']['pose']
W,H=1536,2048
pts=[
 ('shutter_right_head',[-8.38,1.92,45.085],[194,1004],1),
 ('shutter_right_sill',[-8.38,1.05,45.085],[205,1388],1),
 ('door_left_head',[-6.72,2.15,45.18],[405,1040],1),
 ('door_right_head',[-4.92,2.15,45.18],[593,1086],1),
 ('middle_post_top',[-6.6,2.63,43.98],[559,839],1),
 ('far_post_top',[-1.47,2.63,43.98],[845,1016],1),
 ('far_post_base',[-1.47,0,43.98],[844,1322],1),
 ('canopy_far_outer',[-1.12,2.63,43.85],[907,1040],.6),
 ('main_roof_far_front',[-1.07,3.21,44.78],[797,874],1),
 ('far_wall_base',[-1.47,.13,45.18],[746,1305],.5)]
def project(P,x):
 ex,ey,ez,yaw,el,fov,roll=x[:7];sy,cy,se,ce=math.sin(yaw),math.cos(yaw),math.sin(el),math.cos(el);c,s=math.cos(math.radians(roll)),math.sin(math.radians(roll));d=np.array(P)-np.array([ex,ey,ez]);right=np.array([cy,0,-sy]);up=np.array([-sy*se,ce,-cy*se]);forward=np.array([-sy*ce,-se,-cy*ce]);z=d@forward;xx=(d@right)*c-(d@up)*s;yy=(d@up)*c+(d@right)*s;t=math.tan(math.radians(fov)/2)
 if z<.05:return np.array([1e5,1e5])
 return np.array([(.5-xx/(2*z*t*W/H))*W,(.5-yy/(2*z*t))*H])
base=[*seed['eye'],seed['yaw'],seed['el'],seed['fovDeg'],seed['rollDeg']]
lo=[-20,1.25,37,math.radians(-145),math.radians(-25),35,-5];hi=[-7.5,2.2,44.5,math.radians(-70),math.radians(15),115,5]
rows=[]
for mode in ['current_geometry','post_station_diagnostic','apertures_and_end_holdout_post']:
 def world(n,p,x):
  p=list(p)
  if n=='middle_post_top' and mode=='post_station_diagnostic':p[0]=x[7]
  return p
 fit=[a for a in pts if mode!='apertures_and_end_holdout_post' or a[0]!='middle_post_top']
 def fun(x):return np.concatenate([(project(world(n,p,x),x)-uv)*math.sqrt(w) for n,p,uv,w in fit])
 lb=lo+([-9]if mode=='post_station_diagnostic' else[]);ub=hi+([-6]if mode=='post_station_diagnostic'else[])
 trials=[]
 for s in [base,[-11.3,1.7,43.2,-1.8,-.1,80,0],[-14,1.7,39.5,-2.1,-.1,60,0]]:
  ss=s+([-7.55]if mode=='post_station_diagnostic'else[])
  q=least_squares(fun,ss,bounds=(lb,ub),loss='soft_l1',f_scale=25,max_nfev=1600);trials.append(q)
 q=min(trials,key=lambda q:sum(fun(q.x)**2));x=q.x
 rows.append({'mode':mode,'pose':{'geometryFrame':'V33','eye':x[:3].tolist(),'yaw':float(x[3]),'el':float(x[4]),'fovDeg':float(x[5]),'rollDeg':float(x[6]),'dist':seed['dist']},'middlePostXDiagnostic':float(x[7])if len(x)>7 else None,'rmsPerCoordinatePx':float(np.sqrt(np.mean(fun(x)**2))),'activeBounds':q.active_mask.tolist(),'anchors':[{'name':n,'world':world(n,p,x),'sourcePx':uv,'projectedPx':project(world(n,p,x),x).tolist(),'errorPx':(project(world(n,p,x),x)-uv).tolist()}for n,p,uv,w in pts]})
out={'sourceSize':[W,H],'actualRoofFrontLowerY':3.21,'priorPass10StaleRoofHoldoutY':2.95,'baselinePose':seed,'baselineAnchors':[{'name':n,'sourcePx':uv,'projectedPx':project(p,base).tolist()}for n,p,uv,w in pts],'trials':rows,'status':'unaccepted; native review required; geometry diagnostics not installed'}
(ROOT/'tools/pass11_kitchen_front_fit.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps([{'mode':r['mode'],'pose':r['pose'],'middlePostXDiagnostic':r['middlePostXDiagnostic'],'rms':r['rmsPerCoordinatePx']} for r in rows],indent=2))
