/* Ground follows the owner-adjusted planning fence. Planting and levels are
 * illustrative visual model work, not measured landscape design. */
(function(root){
 'use strict';
 root.HopeGroundFit={install(scene){
  const {meshes,pushRuntimeMesh,addTri,update,parseColor,boundary}=scene;
  const definition=boundary.get(),points=definition.points,retired=[],clipped=[];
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
  const roadInner=points.slice(0,3),width=9;
  const normals=roadInner.slice(0,2).map((a,i)=>{const b=roadInner[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return[dz/l,-dx/l];});
  function offset(w){return roadInner.map((p,i)=>{
   if(i===0||i===2){const n=normals[i===0?0:1];return[p[0]+n[0]*w,p[1]+n[1]*w];}
   const n=[normals[0][0]+normals[1][0],normals[0][1]+normals[1][1]],l=Math.hypot(...n);n[0]/=l;n[1]/=l;
   const factor=w/(n[0]*normals[0][0]+n[1]*normals[0][1]);return[p[0]+n[0]*factor,p[1]+n[1]*factor];
  });}
  const outer=offset(width),vergeOuter=offset(width+.5);
  const surface=(raw,a,b,c,y)=>{const sign=cross(a,b,c);if(Math.abs(sign)<1e-9)return;const p=v=>[v[0],y,v[1]];addTri(raw,p(a),p(sign>0?c:b),p(sign>0?b:c),[0,1,0]);};
  function strip(inner,outer,y){const raw=[];for(let i=0;i<inner.length-1;i++){surface(raw,inner[i],outer[i],outer[i+1],y);surface(raw,inner[i],outer[i+1],inner[i+1],y);}return raw;}
  const road=meshes.find(m=>m.id==='site-P_ROAD');if(!road)throw Error('Road mesh missing');
  update(road,strip(roadInner,outer,-.10));road.col=parseColor('#70553f');road.v8Material=32;road.hopeGroundFitted=true;
  const verge=pushRuntimeMesh('HOPE-GROUND-ROAD-OUTER-VERGE','terrain','#79985e',1,strip(outer,vergeOuter,-.101),false,false);verge.v8Material=28;
  // Light campus earth joins the entrance; dark road earth stops at the fence.
  const gate=definition.entrance,a=gate.a,b=gate.b,approach=[a,b,[b[0],2.0],[a[0],2.0]],entry=[];
  surface(entry,approach[0],approach[1],approach[2],-.074);surface(entry,approach[0],approach[2],approach[3],-.074);
  const entryMesh=pushRuntimeMesh('HOPE-GROUND-ENTRANCE-LIGHT-EARTH','terrain','#c5a27d',1,entry,false,false);entryMesh.v8Material=4;
  const layout=scene.layout();
  const planting=root.HopeWestPlanting.install({...scene,points,inside,distanceToFence,layout});
  const report={roadInner:roadInner.map(p=>[...p]),roadOuter:outer,roadWidth:width,roadId:road.id,retired,clipped,planting,greenBase:underlay.id,source:'Visual ground adjustment to the selected planning fence; no survey levels inferred.'};
  if(root.hopeStreetFrontage){const before=root.hopeStreetFrontage.getReport;root.hopeStreetFrontage.getReport=()=>({...before(),road:{id:road.id,modelWidth_m:width,followsPlanningFence:true,innerEdge:roadInner,surveyed:false},groundFit:report});}
  return {get:()=>JSON.parse(JSON.stringify(report)),inside,distanceToFence};
 }};
})(typeof window!=='undefined'?window:globalThis);
