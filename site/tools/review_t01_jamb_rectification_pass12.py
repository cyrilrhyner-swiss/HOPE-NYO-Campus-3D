"""Planar set-out diagnostic conditional on retained outer-bay dimensions."""
from pathlib import Path
import json,numpy as np
world=[[41.050857,2.7455],[41.050857,.02],[43.530857,2.7455],[43.530857,.02]]
photo=[[1075,476],[1055,1738],[1770,233],[1790,1856]]
A=[];b=[]
for (u,v),(x,y) in zip(photo,world):A.extend([[u,v,1,0,0,0,-x*u,-x*v],[0,0,0,u,v,1,-y*u,-y*v]]);b.extend([x,y])
M=np.r_[np.linalg.solve(A,b),1].reshape(3,3)
marks=[('fixed left jamb top',[1180,775]),('fixed left jamb base',[1180,1795]),('fixed right jamb top',[1600,712]),('fixed right jamb base',[1625,1895]),('leaf free top',[1190,754]),('leaf free base',[1195,1809]),('leaf hinge top',[1580,712]),('leaf hinge base',[1600,1900])]
rows=[]
for name,uv in marks:
 q=M@[*uv,1];xy=q[:2]/q[2];rows.append(dict(name=name,sourceUV=uv,frontPlaneXY=xy.tolist()))
r={'method':'Four-point planar rectification of visible accessible-front brick-face corners; camera-independent but conditional on retained outer-bay dimensions.','outerBayWorldXY':world,'outerBaySourceUV':photo,'homographySourcePixelsToWorldXY':M.tolist(),'jambAndLeafMarks':rows,'interpretation':'Fixed left jamb approximatelyX41.53–41.57 agrees with inherited41.596. Right jamb approximatelyX43.02–43.08 differs from inherited42.596. A bounded nominal right-jamb+0.44m repair retains left jamb and outerbay. Doorhead≈Y2.0 supports retaining existing1.98m leafheight.','limits':['Manual source marks are approximately10–20pixels uncertain.','Outer-bay physical dimensions are inherited schematic/CAD values, not surveyed measurements.','Slightly non-coplanar leaf and masonry depth, irregular brick tops and photo distortion limit precision.','Farfront sources0022/0030 qualitatively corroborate narrow rightbrickstrip relative to door; they do not provide a precise independent openingwidth.']}
Path(__file__).with_name('pass12_t01_jamb_rectification.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(rows))
