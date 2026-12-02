/* Ground follows the physical fence. Planting and levels are
 * illustrative visual model work, not measured landscape design. */
(function(root){
 'use strict';
 root.HopeGroundFit={install(scene){
  const {meshes,pushRuntimeMesh,addTri,update,parseColor,boundary}=scene;
  const definition=boundary.get(),points=definition.footprint,retired=[],clipped=[];
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const polygon=points.map(p=>[...p]);
  if(polygon.reduce((s,p,i)=>s+p[0]*polygon[(i+1)%points.length][1]-polygon[(i+1)%points.length][0]*p[1],0)<0)polygon.reverse();
  const ids=polygon.map((_,i)=>i),ears=[];
  while(ids.length>3){let found=false;
   for(let j=0;j<ids.length;j++){
    const a=ids[(j+ids.length-1)%ids.length],b=ids[j],c=ids[(j+1)%ids.length];
    if(cross(polygon[a],polygon[b],polygon[c])<=1e-9)continue;
    if(ids.some(k=>k!==a&&k!==b&&k!==c&&cross(polygon[a],polygon[b],polygon[k])>=0&&cross(polygon[b],polygon[c],polygon[k])>=0&&cross(polygon[c],polygon[a],polygon[k])>=0))continue;
    ears.push([polygon[a],polygon[b],polygon[c]]);ids.splice(j,1);found=true;break;
   }if(!found)throw Error('Ground boundary triangulation failed');
  }
  ears.push(ids.map(i=>polygon[i]));
  function inside(x,z){const p=[x,z];return ears.some(t=>cross(t[0],t[1],p)>=-1e-7&&cross(t[1],t[2],p)>=-1e-7&&cross(t[2],t[0],p)>=-1e-7);}
  function distanceToFence(x,z){let best=Infinity;
   for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));}return best;
  }
  function clipTriangle(vertices,ear){let poly=vertices;
   for(let k=0;k<3&&poly.length;k++){
    const a=ear[k],b=ear[(k+1)%3],side=v=>cross(a,b,[v[0],v[2]]),out=[];
    for(let j=0;j<poly.length;j++){
     const p=poly[j],q=poly[(j+1)%poly.length],dp=side(p),dq=side(q),pin=dp>=-1e-7,qin=dq>=-1e-7;
     if(pin)out.push(p);
     if(pin!==qin){const t=dp/(dp-dq);out.push(p.map((v,i)=>v+(q[i]-v)*t));}
    }poly=out;
   }return poly;
  }
  function emit(raw,p){for(let j=1;j+1<p.length;j++){
   const a=p[0],b=p[j],c=p[j+1];if(Math.abs(cross([a[0],a[2]],[b[0],b[2]],[c[0],c[2]]))<1e-9)continue;
   raw.push(...a,...b,...c);
  }}
  const oldRoad=/^(?:V46-STREET-ROAD-|V47-STREET-|V48-ROAD-OUTER-GREEN-VERGE)/;
  for(const m of meshes){
   if(m.id==='ground-base'||oldRoad.test(m.id)){m.hidden=true;m.hopeGroundRetired=true;retired.push(m.id);}
  }
  const underlay=meshes.find(m=>m.id==='HOPE-BOUNDARY-GROUND');
  if(!underlay)throw Error('Continuous boundary ground is missing');
  underlay.col=parseColor('#83a268');underlay.v8Material=28;
  // Clip source soil/grass/path patches to the concave outline, using its
  // non-overlapping ears; the old rectangular edges no longer protrude.
  for(const m of meshes){
   if(m.hidden||!m.raw?.length||m===underlay||m.id==='site-P_ROAD')continue;
   if(!(m.cat==='terrain'||/GROUND|FAR-GARDEN-GREEN/.test(m.id)))continue;
   const out=[];
   for(let i=0;i+17<m.raw.length;i+=18){
    const tri=[0,6,12].map(j=>Array.from(m.raw.slice(i+j,i+j+6)));
    for(const ear of ears)emit(out,clipTriangle(tri,ear));
   }
   update(m,out);m.hopeGroundClipped=true;clipped.push(m.id);
   if(/^(?:site-P_GARDEN|site-P_FOREST|site-P_GRASS|R28-WEST-GROUND|R28-V57-FAR-GARDEN-GREEN)$/.test(m.id)){
    m.v8Material=28;m.col=parseColor(m.id==='site-P_FOREST'?'#6f925e':'#88aa6d');
   }
  }
  // The road meets the physical fence on the entrance side. The last point
  // is the corner where the fence turns away from the road.
  const sideFence=definition.fenceRuns.findIndex(run=>run.handle==='BOUNDARY-2');
  const roadInner=points.slice(0,sideFence+1),width=9,roadY=-.10;
  // The earth margin opens out towards the woodland and the RT02 corner.
  // Keep it narrow beside the entrance and the photo-matched tank frontage.
  const entranceX=definition.entrance.center[0];
  const shoulderWidths=roadInner.map(([x])=>.55+.52*Math.min(1,Math.abs(x-entranceX)/45));
  const normals=roadInner.slice(0,-1).map((a,i)=>{
   const b=roadInner[i+1],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   return [dz/length,-dx/length];
  });
  function offset(widthAt){
   return roadInner.map((p,i)=>{
    const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)];
    const miter=[a[0]+b[0],a[1]+b[1]];
    const factor=widthAt(i)/(miter[0]*a[0]+miter[1]*a[1]);
    return [p[0]+miter[0]*factor,p[1]+miter[1]*factor];
   });
  }
  const outer=offset(()=>width),carriageway=offset(i=>shoulderWidths[i]);
  function strip(inner,outer,y){
   const raw=[],lift=([x,z])=>[x,y,z];
   for(let i=1;i<inner.length;i++){
    const a=lift(inner[i-1]),b=lift(outer[i-1]),c=lift(outer[i]),d=lift(inner[i]);
    addTri(raw,a,c,b,[0,1,0]);addTri(raw,a,d,c,[0,1,0]);
   }
   return raw;
  }
  const road=meshes.find(m=>m.id==='site-P_ROAD');if(!road)throw Error('Road mesh missing');
  update(road,strip(carriageway,outer,roadY));
  road.col=parseColor('#74583e');road.v8Material=32;road.hopeGroundFitted=true;
  const shoulderRaw=strip(roadInner,carriageway,roadY);
  // Close the small vertical earth edge where road grade meets the site soil.
  for(let i=1;i<roadInner.length;i++){
   const edgePoint=([x,z],y)=>[x,y,z];
   const a=edgePoint(roadInner[i-1],roadY),b=edgePoint(roadInner[i],roadY);
   const c=edgePoint(roadInner[i],underlay.raw[1]),d=edgePoint(roadInner[i-1],underlay.raw[1]);
   const [nx,nz]=normals[i-1],inward=[-nx,0,-nz];
   addTri(shoulderRaw,a,b,c,inward);
   addTri(shoulderRaw,a,c,d,inward);
  }
  const shoulder=pushRuntimeMesh('HOPE-GROUND-ROAD-SHOULDER','terrain','#967858',1,shoulderRaw,false,false);
  shoulder.v8Material=4;

  // A short dirt transition goes through the gate at the height of the
  // unpaved road and blends into the existing court a metre inside.
  const {a,b,clearWidth}=definition.entrance;
  const along=[(b[0]-a[0])/clearWidth,(b[1]-a[1])/clearWidth];
  const inward=[-along[1],along[0]];
  const left=[a[0]-along[0]*.14,a[1]-along[1]*.14];
  const right=[b[0]+along[0]*.14,b[1]+along[1]*.14];
  const courtY=meshes.find(m=>m.id==='site-P_CAMPUS').raw[1];
  const inner=([x,z])=>[x+inward[0],courtY+.001,z+inward[1]];
  const outerLeft=[left[0],roadY,left[1]],outerRight=[right[0],roadY,right[1]];
  const innerLeft=inner(left),innerRight=inner(right),entry=[];
  const slope=roadY-courtY-.001,normalLength=Math.hypot(1,slope);
  const normal=[slope*inward[0]/normalLength,1/normalLength,slope*inward[1]/normalLength];
  addTri(entry,outerLeft,innerLeft,innerRight,normal);
  addTri(entry,outerLeft,innerRight,outerRight,normal);
  const entryMesh=pushRuntimeMesh('HOPE-GROUND-ENTRANCE-LIGHT-EARTH','terrain','#a48868',1,entry,false,false);
  entryMesh.v8Material=4;
  const woodlandMargin=finishWoodlandMargin();
  function finishWoodlandMargin(){
   // The views from Block B and the gate show exposed earth and leaf litter
   // reaching the tree line. Follow the existing model edge at the same grade.
   const forest=meshes.find(mesh=>mesh.id==='site-P_FOREST'&&!mesh.hidden&&mesh.raw?.length);
   if(!forest)return null;
   const vertices=[];
   for(let i=0;i<forest.raw.length;i+=18){
    vertices.push([0,6,12].map(offset=>Array.from(forest.raw.slice(i+offset,i+offset+6))));
   }
   const firstZ=4.8, lastZ=36;
   const stations=new Set([firstZ,lastZ]);
   for(let z=5;z<lastZ;z+=1.1)stations.add(z);
   for(const face of vertices)for(const p of face)if(p[2]>firstZ&&p[2]<lastZ)stations.add(p[2]);
   const sections=[...stations].sort((a,b)=>a-b).map(z=>{
    let edge=-Infinity;
    for(const face of vertices)for(let i=0;i<3;i++){
     const a=face[i],b=face[(i+1)%3];
     if(z<Math.min(a[2],b[2])||z>Math.max(a[2],b[2]))continue;
     const dx=b[0]-a[0],dz=b[2]-a[2];
     edge=Math.max(edge,Math.abs(dz)<1e-8?Math.max(a[0],b[0]):a[0]+dx*(z-a[2])/dz);
    }
    const taper=Math.min(1,(z-firstZ)/1.5,(lastZ-z)/1.5);
    const width=taper*(.76+.22*Math.sin(z*2.7)+.14*Math.sin(z*6.1));
    return {z,edge,earth:edge-width*.52,litter:edge-width};
   });
   if(sections.some(p=>p.edge<6||p.edge>9))return null;

   function clip(poly,side){
    const kept=[];
    for(let i=0;i<poly.length;i++){
     const a=poly[i],b=poly[(i+1)%poly.length],sa=side(a),sb=side(b);
     if(sa>=0)kept.push(a);
     if((sa>=0)!==(sb>=0)){
      const t=sa/(sa-sb);
      kept.push(a.map((v,k)=>v+t*(b[k]-v)));
     }
    }
    return kept;
   }
   const retained=[],litter=[],earth=[];
   const minLitterX=Math.min(...sections.map(p=>p.litter));
   for(const face of vertices){
    if(face.every(p=>p[0]<minLitterX)){
     emit(retained,face);
     continue;
    }
    emit(retained,clip(face,p=>firstZ-p[2]));
    emit(retained,clip(face,p=>p[2]-lastZ));
    for(let i=1;i<sections.length;i++){
     const a=sections[i-1],b=sections[i];
     const span=clip(clip(face,p=>p[2]-a.z),p=>b.z-p[2]);
     if(span.length<3)continue;
     const line=key=>p=>p[0]-(a[key]+(b[key]-a[key])*(p[2]-a.z)/(b.z-a.z));
     const soilSide=line('earth'),litterSide=line('litter');
     emit(retained,clip(span,p=>-litterSide(p)));
     emit(litter,clip(clip(span,litterSide),p=>-soilSide(p)));
     emit(earth,clip(span,soilSide));
    }
   }
   if(!retained.length||!litter.length||!earth.length)return null;
   update(forest,retained);
   const exposed=pushRuntimeMesh('HOPE-GROUND-WOODLAND-EXPOSED-EARTH','terrain','#ad936d',1,earth,false,false);
   const leaves=pushRuntimeMesh('HOPE-GROUND-WOODLAND-LEAF-LITTER','terrain','#918361',1,litter,false,false);
   exposed.v8Material=4;
   leaves.v8Material=4;
   const sourceArea=vertices.reduce((total,[a,b,c])=>total+Math.abs(cross([a[0],a[2]],[b[0],b[2]],[c[0],c[2]]))/2,0);
   return {sources:['p_0515_0054','p_0515_0071','p_0515_0075'],meshIds:[exposed.id,leaves.id],level:forest.raw[1],sourceArea};
  }
  const layout=scene.layout();
  const planting=root.HopeWestPlanting.install({...scene,points,inside,distanceToFence,layout});
  const report={roadInner:roadInner.map(p=>[...p]),roadOuter:outer,roadWidth:width,roadId:road.id,shoulderWidths,shoulderId:shoulder.id,retired,clipped,planting,woodlandMargin,greenBase:underlay.id,source:'Road and terrain fitted to the annotated physical fence. Levels are model estimates.'};
  if(root.hopeStreetFrontage){const before=root.hopeStreetFrontage.getReport;root.hopeStreetFrontage.getReport=()=>({...before(),road:{id:road.id,modelWidth_m:width,followsPhysicalFence:true,innerEdge:roadInner,surveyed:false},groundFit:report});}
  return {get:()=>JSON.parse(JSON.stringify(report)),inside,distanceToFence};
 }};
})(typeof window!=='undefined'?window:globalThis);
