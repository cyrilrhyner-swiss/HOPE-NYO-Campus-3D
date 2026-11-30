"""Read-only camera study against actual initialized mesh vertices.
The optional roof offset is a diagnostic scalar, never a source/model mutation.
"""
import json,math,pathlib,numpy as np
from scipy.optimize import least_squares
ROOT=pathlib.Path(__file__).resolve().parent.parent
runtime=json.loads(pathlib.Path('./pass10-a-runtime.json').read_text())
prior=json.loads((ROOT/'tools/pass7_storage_and_a_end_review.json').read_text())['aGardenEndReview']['trialStudy']
ASPECT=2560/1182
# The tank is a component of two shared three-tank batches. Use its exact vertices.
tank=[]
for m in runtime['parts']:
 if m['id'] in ['tanks-body','tanks-rim']:
  a=np.array(m['raw']).reshape(-1,6)[:,:3];tank.extend(a[(a[:,0]>54)&(a[:,2]>38)].tolist())
tank=np.unique(np.array(tank),axis=0)
roof_z=np.array([10,18,26,34,37.95])
# Photo line: midpoint of the blue opposite-wall fascia, avoiding the far high edge.
source={
 '66':{'line':np.array([[8,549],[1395,37]],float)/[2560,1182],'tankMin':[.914,.457]},
 '69':{'line':np.array([[153,598],[1505,140]],float)/[2560,1182],'tankMin':[.848,.523]}}
for k in source:
 source[k]['points']=np.array([p['world'] for p in prior[k]['points']]);source[k]['photo']=np.array([p['photo'] for p in prior[k]['points']])

def project(world,p):
 x,y,z,yaw,el,fov,roll=p;sy,cy,se,ce=np.sin(yaw),np.cos(yaw),np.sin(el),np.cos(el);r=roll*np.pi/180;c,s=np.cos(r),np.sin(r)
 d=np.asarray(world)-[x,y,z];X=d@np.array([cy,0,-sy]);Y=d@np.array([-sy*se,ce,-cy*se]);Z=d@np.array([-sy*ce,-se,-cy*ce]);xx=X*c-Y*s;yy=Y*c+X*s;t=np.tan(fov*np.pi/360)
 return np.stack([.5-xx/(2*Z*t*ASPECT),.5-yy/(2*Z*t)],axis=1)

def components(k,p,delta=0,edge='near'):
 s=source[k];q=project(s['points'],p);point=(q-s['photo'])*[ASPECT,1]
 tx=project(tank,p);tank_r=np.min(tx,axis=0)-s['tankMin'];tank_r=tank_r*[ASPECT,1]
 # Actual visible fascia centerline follows X59.383709 atY3.52.
 X,Y=(59.383709,3.52) if edge=='near' else (52.083710,4.40)
 qr=project(np.array([[X,Y+delta,z] for z in roof_z]),p);a,b=s['line'];d=(b-a)*[ASPECT,1];n=np.array([-d[1],d[0]])/np.linalg.norm(d);line=((qr-a)*[ASPECT,1])@n
 return point,tank_r,line,q,tx,qr

LO=np.array([60,1.05,38.1,.2,-.35,25,-6]);HI=np.array([75,2.6,50,1.4,.2,100,6])
seeds={k:np.array([*runtime['pilots']['p_0518_00'+k]['candidatePose']['eye'],runtime['pilots']['p_0518_00'+k]['candidatePose']['yaw'],runtime['pilots']['p_0518_00'+k]['candidatePose']['el'],runtime['pilots']['p_0518_00'+k]['candidatePose']['fovDeg'],0]) for k in source}

def loss1(p,k,delta=0,edge='near',weights=(1,1,1)):
 a,b,c,*_=components(k,p,delta,edge);return np.r_[a.flatten()*weights[0],b*weights[1],c*weights[2]]

def pose(p):return {'geometryFrame':'V33','eye':p[:3].tolist(),'yaw':float(p[3]),'el':float(p[4]),'fovDeg':float(p[5]),'rollDeg':float(p[6]),'dist':float(runtime['pilots']['p_0518_0066']['candidatePose']['dist'])}
def summary(k,p,delta=0,edge='near'):
 a,b,c,q,t,r=components(k,p,delta,edge)
 pp=pose(p);pp['dist']=float(runtime['pilots']['p_0518_00'+k]['candidatePose']['dist'])
 return {'pose':pp,'roofOffsetDiagnostic':float(delta),'edgeHypothesis':edge,'apertureRmsPixels':float(np.sqrt(np.mean(a*a))*1182),'tankMinErrorPixels':(b*1182).tolist(),'fasciaLineRmsPixels':float(np.sqrt(np.mean(c*c))*1182),'projectedApertureCorners':q.tolist(),'projectedTankBBox':[float(t[:,0].min()),float(t[:,1].min()),float(t[:,0].max()),float(t[:,1].max())],'projectedRoofSamples':r.tolist(),'activeBounds':[i for i in range(7) if abs(p[i]-LO[i])<.001 or abs(p[i]-HI[i])<.001]}

out={'sourceRoofLines':{k:v['line'].tolist() for k,v in source.items()},'sourceTankMin':{k:v['tankMin'] for k,v in source.items()},'actualTankVertices':int(len(tank)),'currentGeometry':{},'roofLineHoldout':{},'farEdgeHypothesis':{}}
rng=np.random.default_rng(10)
for k in source:
 allseeds=[seeds[k],np.array([65,1.6,42,.85,-.08,40,0])]+[np.array([rng.uniform(62,69),rng.uniform(1.1,2.4),rng.uniform(39,46),rng.uniform(.6,1.1),rng.uniform(-.12,.04),rng.uniform(35,70),0]) for _ in range(3)]
 for typ,edge,weights in [('currentGeometry','near',(1,1,1)),('roofLineHoldout','near',(1,1,0)),('farEdgeHypothesis','far',(1,1,1))]:
  res=[least_squares(loss1,np.clip(p,LO+1e-8,HI-1e-8),bounds=(LO,HI),args=(k,0,edge,weights),max_nfev=1200) for p in allseeds]
  best=min(res,key=lambda r:np.dot(r.fun,r.fun));out[typ][k]=summary(k,best.x,edge=edge)
# One shared vertical offset fitted across the two independent photos; diagnostic only.
def joint(v):return np.r_[loss1(v[:7],'66',v[14]),loss1(v[7:14],'69',v[14])]
init=np.r_[list(out['currentGeometry']['66']['pose']['eye']),out['currentGeometry']['66']['pose']['yaw'],out['currentGeometry']['66']['pose']['el'],out['currentGeometry']['66']['pose']['fovDeg'],out['currentGeometry']['66']['pose']['rollDeg'],list(out['currentGeometry']['69']['pose']['eye']),out['currentGeometry']['69']['pose']['yaw'],out['currentGeometry']['69']['pose']['el'],out['currentGeometry']['69']['pose']['fovDeg'],out['currentGeometry']['69']['pose']['rollDeg'],.5]
r=least_squares(joint,init,bounds=(np.r_[LO,LO,-.4],np.r_[HI,HI,1.8]),max_nfev=2500)
out['sharedOffsetDiagnostic']={'offset':float(r.x[14]),'66':summary('66',r.x[:7],r.x[14]),'69':summary('69',r.x[7:14],r.x[14])}
pathlib.Path('./pass10-a-jointfit.json').write_text(json.dumps(out,indent=2))
for typ in ['currentGeometry','roofLineHoldout','farEdgeHypothesis']:
 for k,r in out[typ].items():print(typ,k,'RMS',r['apertureRmsPixels'],'tankErr',r['tankMinErrorPixels'],'roof',r['fasciaLineRmsPixels'],'pose',r['pose'])
print('SHARED OFFSET',out['sharedOffsetDiagnostic']['offset'])
for k in source:print(k,out['sharedOffsetDiagnostic'][k]['pose'],out['sharedOffsetDiagnostic'][k]['apertureRmsPixels'],out['sharedOffsetDiagnostic'][k]['tankMinErrorPixels'],out['sharedOffsetDiagnostic'][k]['fasciaLineRmsPixels'])
