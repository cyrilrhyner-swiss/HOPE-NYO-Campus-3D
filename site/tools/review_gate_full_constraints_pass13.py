"""Bounded gate/B/TR07 diagnostic; no app writes and no rendering hidden layers.
The source broad-leaf entrance-tree base is an interval, not exact survey evidence.
"""
import json, numpy as np
from pathlib import Path
from scipy.optimize import least_squares
import review_gate_three_view_pass13 as m
f=json.load(open('tools/pass13_gate_three_view_fit.json'))
tree=np.array([[16,0,3.1]])
# Broad intervals cover source-visible trunk-to-ground junction and partial occlusion.
boxes={'p_0515_0039':np.array([[2010,1060],[2090,1125]]),
       'p_0515_0043':np.array([[1695,800],[1765,875]]),
       'p_0515_0071':np.array([[560,1060],[650,1140]])}

def vector(row):
 out=[]
 for key in m.keys:
  c=row['photos'][key]['candidatePose'];out+=c['eye']+[c['yaw'],c['el'],c['fovDeg'],c['rollDeg']]
 return np.array(out+[row['gateSlideX']])

def base_res(p,dx=None):return m.residual(p,dx)

def full_res(p,dx=None,treeweight=1.):
 r=list(base_res(p,dx))
 for i,key in enumerate(m.keys):
  uv,depth=m.proj(p[i*7:(i+1)*7],tree,True); px=uv[0]*[m.W,m.H];box=boxes[key]
  r.extend((np.maximum(box[0]-px,0)+np.minimum(box[1]-px,0))/m.H*treeweight)
  r.append(max(0,.2-depth[0])*.1)
 return np.array(r)

def robustcost(r):
 return float(np.sum(.018**2*(np.sqrt(1+(r/.018)**2)-1)))

def report(p,label,fun,dx=None,bounds=None):
 delta=float(p[-1] if dx is None else dx);r=fun(p,dx);res={'label':label,'gateSlideX':delta,'gateSlideZ':delta*m.slope,'allResidualRmsPx':float(np.sqrt(np.mean(r*r))*m.H),'robustCost':robustcost(r),'activeBounds':[],'photos':{}}
 if bounds is not None:
  lo,hi=bounds;res['activeBounds']=[{'index':i,'value':float(p[i]),'lower':float(lo[i]),'upper':float(hi[i])} for i in range(len(p)) if min(abs(p[i]-lo[i]),abs(p[i]-hi[i]))<.002]
 for i,key in enumerate(m.keys):
  c=p[i*7:(i+1)*7];uv,depth=m.proj(c,tree,True);px=uv[0]*[m.W,m.H];box=boxes[key]
  g=m.gate_front if i<2 else m.gate71;target=m.UVgate[key] if i<2 else m.UVgate71;guv=m.proj(c,m.shift(g,delta))*[m.W,m.H]
  row={'candidatePose':m.pose(c,key),'gateProjectedPixels':guv.tolist(),'gateErrorsPixels':(guv-target*[m.W,m.H]).tolist(),'treeBaseProjectedPixels':px.tolist(),'treeDepth':float(depth[0]),'treeBaseObservedBox':box.tolist(),'treeIntervalViolationPixels':(np.maximum(box[0]-px,0)+np.minimum(box[1]-px,0)).tolist()}
  if i<2:row['roofProjectedPixels']=(m.proj(c,m.roof)*[m.W,m.H]).tolist()
  else:
   row['cornerProjectedPixels']=(m.proj(c,m.corner71)*[m.W,m.H]).tolist();row['nearEdgeProjectedPixels']=(m.proj(c,m.shift(m.near_right_edge71,delta))*[m.W,m.H]).tolist();row['canopyProjectedPixels']=(m.proj(c,m.canopy71)*[m.W,m.H]).tolist()
  res['photos'][key]=row
 return res

def solve(label,fun,start,dx=None,tries=3,bounds=None):
 lo,hi=(m.lo.copy(),m.hi.copy()) if bounds is None else bounds
 rng=np.random.default_rng(43);fits=[]
 for n in range(tries):
  p=start.copy()
  if n:p+=rng.normal(0,[1.5,.18,2.0,.10,.03,7,.6]*3+[1.2])
  q=least_squares(lambda p:fun(p,dx),np.clip(p,lo+1e-5,hi-1e-5),bounds=(lo,hi),loss='soft_l1',f_scale=.018,max_nfev=1000)
  fits.append(q)
 q=min(fits,key=lambda q:robustcost(fun(q.x,dx)));return report(q.x,label,fun,dx,(lo,hi)),q.x

if __name__=='__main__':
 out={'annotationUnits':'2560x1182 source pixels','treeWorldBase':tree.tolist(),'treeBaseBoxes':{k:v.tolist() for k,v in boxes.items()},'treeProvenance':'TR07 original TR source anchor; position and dimensions are not surveyed. Broad interval used as a consistency constraint, never a precise control point.'}
 p=vector(f['joint']);out['roof_gate_candidate_tree_holdout']=report(p,'Existing three-view gate/roof candidate with TR07 held out',full_res,bounds=(m.lo,m.hi))
 out['full_constraints'],p=solve('Gate+B+TR07 shared-station fit',full_res,p,tries=4)
 out['full_constraints_current_gate'],_=solve('Gate+B+TR07 current station',full_res,vector(f['current']),dx=0,tries=2)
 out['profile']={}
 for d in [-12,-10,-9,-8,-7,-6,-4,0]:
  r,_=solve('Gate+B+TR07 fixed station '+str(d),full_res,p,dx=d,tries=1);out['profile'][str(d)]=r
 lo,hi=m.lo.copy(),m.hi.copy();hi[15]=4.5
 out['height_relaxed_71'],_=solve('Diagnostic only: allow photo71 eye up to 4.5m',full_res,p,tries=3,bounds=(lo,hi))
 # Evaluate the prior profile in a common robust objective, preventing an RMS-only decision.
 out['gate_roof_profile_costs']={}
 for d,row in f['profile'].items():
  rr=base_res(vector(row),row['gateSlideX']);out['gate_roof_profile_costs'][d]={'robustCost':robustcost(rr),'rmsIncludingDepthZerosPx':row['rmsPerCoordinatePixels']}
 Path('tools/pass13_gate_full_constraints_fit.json').write_text(json.dumps(out,indent=2)+'\n')
 print(json.dumps({k:({kk:vv for kk,vv in v.items() if kk!='photos'} if k in ['full_constraints','full_constraints_current_gate','height_relaxed_71'] else {d:{'deltaX':r['gateSlideX'],'rmsPx':r['allResidualRmsPx'],'cost':r['robustCost'],'bounds':r['activeBounds']} for d,r in v.items()} if k=='profile' else v) for k,v in out.items() if k not in ['roof_gate_candidate_tree_holdout']},indent=2))
