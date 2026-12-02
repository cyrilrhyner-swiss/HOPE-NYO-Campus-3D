import json, numpy as np
from scipy.optimize import least_squares
from pathlib import Path
data=json.loads((Path(__file__).resolve().parent/'pass14_storage_fit_input.json').read_text())
def project(P,v):
 E=v[:3]; yaw,el,fov,roll=v[3:]; sy,cy,se,ce=np.sin(yaw),np.cos(yaw),np.sin(el),np.cos(el);d=np.asarray(P)-E;r=np.deg2rad(roll); c,s=np.cos(r),np.sin(r)
 x=d@np.array([cy,0,-sy]); y=d@np.array([-sy*se,ce,-cy*se]); z=d@np.array([-sy*ce,-se,-cy*ce]);xx=x*c-y*s;yy=y*c+x*s;t=np.tan(np.deg2rad(fov)/2)
 return np.stack([.5-xx/(2*z*t*4/3),.5-yy/(2*z*t)],axis=-1)
T=np.array(data['vertices'])
def box(v):
 q=project(T,v);return np.r_[q.min(0),q.max(0)]
P=np.array([[52.183709,3.16,7.19],[52.183709,2.75,1.35],[52.533709,.13,6.84],[52.533709,3.006,6.84],[50.053709,2.655,6.505],[50.053709,-.118,6.505],[52.44671,2.88156,4.25],[52.44671,.13,4.25],[59.383709,3.58,8.55],[58.983709,.13,9.1]])
S=np.array([[330,95],[1112,397],[461,795],[447,206],[633,226],[648,1104],[910,376],[914,735],[303,445],[258,698]],float)/[1600,1200]
B=np.array([.588,.345,.803,.685]);ids=[0,1,2,3,4,5,6,7,8,9]
lo=np.array([43,.85,6.0,-1.6,-.5,35,-5]);hi=np.array([51.8,2.3,13,-.4,.4,115,5]);
seeds=[np.array(s) for s in data['seeds']]
out=[]
for hw in [1,2,4,8,16]:
 for uw in [1,1.75]:
  def fun(v):
   q=project(P,v);b=box(v);e=(q-S)*[4/3,1]; e[:4]*=uw
   # equal weight to all ten facade/collector/passage anchors; prioritize
   # the actual projected tank height in addition to its outer bounding box.
   return np.r_[e.ravel(),(b-B)*[4/3,1,4/3,1],hw*((b[3]-b[1])-(B[3]-B[1]))]
  rs=[least_squares(fun,np.clip(sd,lo+1e-8,hi-1e-8),bounds=(lo,hi),max_nfev=1200) for sd in seeds[:4]]
  r=min(rs,key=lambda a:a.fun@a.fun);v=r.x;q=project(P,v);b=box(v);err=(q-S)*[1600,1200];
  out.append({'heightWeight':hw,'archWeight':uw,'pose':{'eye':v[:3].tolist(),'yaw':v[3],'el':v[4],'fovDeg':v[5],'rollDeg':v[6],'dist':6.848539990392111,'geometryFrame':'V33'},'tankBBox':b.tolist(),'tankErrorPx':((b-B)*[1600,1200,1600,1200]).tolist(),'tankHeightErrorPx':float(((b[3]-b[1])-(B[3]-B[1]))*1200),'anchorErrorPx':err.tolist(),'activeBounds':[i for i in range(7) if min(abs(v[i]-lo[i]),abs(v[i]-hi[i]))<.001]})
# Print results without changing the checked-in report.

for a in out:
 print(a['heightWeight'],a['archWeight'],'height',round(a['tankHeightErrorPx']),'tank',[round(x) for x in a['tankErrorPx']],'roof',[round(x) for x in a['anchorErrorPx'][0]],'posttop/base',[[round(x) for x in a['anchorErrorPx'][i]] for i in (4,5)],'passage',[[round(x) for x in a['anchorErrorPx'][i]] for i in (8,9)],'pose',a['pose'])
