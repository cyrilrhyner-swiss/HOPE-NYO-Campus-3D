'use strict';
// Executes the actual campus geometry and terrain/planting installers. Canvas,
// GPU and DOM layout are mocked; this checks geometry, not rendered pixels.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const harness=path.join(__dirname,'test_living_campus.cjs');
let prefix=fs.readFileSync(harness,'utf8').split("const assert=require('node:assert/strict');")[0];
const factories=['hope-boundary-geometry-v168.js','hope-ground-v169.js','hope-west-planting-v169.js'];
prefix=prefix.replace('i===4?',"scripts[i].includes('const canvas=')?")
 .replace('timeout:30000','timeout:120000')
 .replace('window.__audit={meshes,','window.__audit={lines,meshes,')
 .replace('createElement:t=>new El(t),','createElement:t=>new El(t),createElementNS:(ns,t)=>new El(t),')
 .replace('const scripts=',factories.map(file=>`vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/${file}'),'utf8'),context,{filename:'${file}'});`).join('\n')+'\nconst scripts=');
const context=new Function('require','__dirname','process',prefix+'\nreturn context;')(
 createRequire(harness),__dirname,{...process,argv:[process.execPath,__filename,process.argv[2]||path.join(__dirname,'../dist/index.html')]});
const near=(a,b,t=1e-5,label='number')=>assert(Math.abs(a-b)<=t,`${label}: ${a} != ${b}`);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const segmentDistance=(p,a,b)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)));
 return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);
};
assert(context.hopeBoundaryGeometry,'Reviewed boundary remains installed');
assert(context.hopeGroundFit,'Ground fitting installer is available');
const boundary=context.hopeBoundaryGeometry.get(),fit=context.hopeGroundFit.get(),points=boundary.footprint;
assert.equal(boundary.points.length,10);
assert.equal(points.length,boundary.fenceRuns.length);
const inside=p=>{
 for(let i=0;i<points.length;i++)if(segmentDistance(p,points[i],points[(i+1)%points.length])<1e-4)return false;
 let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[i],b=points[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
 }return yes;
};
assert.equal(fit.roadId,'site-P_ROAD','Existing road object is reused');
near(fit.roadWidth,9,1e-6,'Road width');
const frontageEnd=boundary.fenceRuns.findIndex(run=>run.handle==='BOUNDARY-2');
assert.equal(fit.roadInner.length,frontageEnd+1);
assert.equal(fit.shoulderWidths.length,fit.roadInner.length);
assert(Math.max(...fit.shoulderWidths)-Math.min(...fit.shoulderWidths)>.4,'The road has a varying earth margin');
const gateVerge=fit.roadInner.findIndex(p=>dist(p,boundary.entrance.fenceConnections.classroom)<.0001);
assert(fit.shoulderWidths[gateVerge]<.59,'The shoulder stays narrow at the entrance');
for(let i=0;i<=frontageEnd;i++)near(dist(fit.roadInner[i],points[i]),0,1e-6,'Shoulder meets the physical fence');
const boundaryEnds=points.slice(frontageEnd+1);
assert(fit.roadOuter.every(p=>!boundaryEnds.some(q=>dist(q,p)<.01)),'Road terminates before the return behind Block A');
const audit=context.__audit;assert(audit?.meshes,'Core geometry capture available');
const meshes=audit.meshes,visible=meshes.filter(m=>audit.canRender(m));
const base=meshes.find(m=>m.id==='ground-base');
assert(base&&base.hidden,'Original rectangular ground base is retired');
const green=visible.find(m=>m.id==='HOPE-BOUNDARY-GROUND');
assert(green,'Boundary-shaped ground is visible');
assert.equal(green.v8Material,28,'Boundary-shaped ground uses the green-ground material');
const road=visible.find(m=>m.id===fit.roadId),shoulder=visible.find(m=>m.id===fit.shoulderId);
assert(road?.raw?.length&&shoulder?.raw?.length,'Road and shoulder are present');
const frontage=fit.roadInner;
let connectedSoil=false;
function triangleSamples(mesh,fn){
 for(let i=0;i+17<mesh.raw.length;i+=18){
  const a=mesh.raw.slice(i,i+3),b=mesh.raw.slice(i+6,i+9),c=mesh.raw.slice(i+12,i+15);
  const samples=[a,b,c,[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3,(a[2]+b[2]+c[2])/3]];
  for(const p of samples)fn(p);
 }
}
for(const surface of [road,shoulder]){
 triangleSamples(surface,([x,y,z])=>{
  assert(!inside([x,z]),'Road and shoulder stay beyond the school fence');
  const lateral=Math.min(...frontage.slice(1).map((b,i)=>segmentDistance([x,z],frontage[i],b)));
  if(surface===shoulder&&lateral<1e-5){
   assert(y>=green.raw[1]-1e-7&&y<=-.10+1e-7,'Earth edge spans the road and site grades');
   connectedSoil ||= Math.abs(y-green.raw[1])<1e-6;
  }else near(y,-.10,1e-7,'Street grade');
  assert(lateral<=fit.roadWidth+.16,'Street stays within the nominal width');
 });
}
assert(connectedSoil,'Earth edge meets the continuous soil underlay');
triangleSamples(green,([x,,z])=>{
 assert(context.hopeGroundFit.inside(x,z)||points.some((p,i)=>segmentDistance([x,z],p,points[(i+1)%points.length])<1e-4),
  'Ground underlay ends at the physical fence');
});
const entrySoil=visible.find(m=>m.id==='HOPE-GROUND-ENTRANCE-LIGHT-EARTH');
const court=visible.find(m=>m.id==='site-P_CAMPUS');
assert(entrySoil.v8Material===4&&entrySoil.raw.length===36);
triangleSamples(entrySoil,([x,y,z])=>{
 assert(y>=court.raw[1]&&y<=-.10+1e-7,'Soil goes from road grade to the existing courtyard grade');
 assert(context.hopeGroundFit.inside(x,z)||frontage.some((p,i)=>i>0&&segmentDistance([x,z],frontage[i-1],p)<1e-4),
  'The gate transition runs from the fence into the school');
});
const trees=context.hopeGeometryV33.getTreeInventory();
assert(trees.every(t=>context.hopeGroundFit.inside(t.x,t.z)),'Tree inventory provides no exterior roots');
for(const treeMesh of context.hopePhotoCorrectionScene.getTreeMeshes()){
 const retained=new Set(trees.map(tree=>tree.id));
 assert(treeMesh.treeRanges.ranges.every(range=>retained.has(range.tree)),'Visible tree batches have the same filtered inventory');
}
const litter=/^(?:V46-STREET-ROAD-EDGE-STONES-|V46-STREET-ROAD-VERGE-GRASS-|V47-STREET-LEAF-LITTER-|V47-STREET-STORAGE-VERGE-)/;
for(const m of visible.filter(m=>litter.test(m.id)&&m.raw?.length)){
 for(let i=0;i+17<m.raw.length;i+=18){
  const p=[(m.raw[i]+m.raw[i+6]+m.raw[i+12])/3,(m.raw[i+2]+m.raw[i+8]+m.raw[i+14])/3];
  assert(!inside(p),`Old road detail remains inside the parcel: ${m.id}`);
 }
}
assert(Array.isArray(fit.retired)&&fit.retired.length,'Retired terrain/detail sources are recorded');
for(const id of fit.retired){const m=meshes.find(m=>m.id===id);if(m)assert(m.hidden,`Retired source stays hidden: ${id}`);}
assert(Array.isArray(fit.clipped),'Clipped source terrain is recorded');
const margin=fit.woodlandMargin,forest=visible.find(mesh=>mesh.id==='site-P_FOREST');
assert(forest&&margin?.meshIds.length===2,'The visible woodland has two photo-supported surface bands');
const finishes=margin.meshIds.map(id=>visible.find(mesh=>mesh.id===id));
assert(finishes.every(mesh=>mesh?.raw?.length&&mesh.v8Material===4));
function woodlandArea(mesh){
 let area=0;
 for(let i=0;i<mesh.raw.length;i+=18){
  const [a,b,c]=[0,6,12].map(offset=>mesh.raw.slice(i+offset,i+offset+3));
  for(const p of [a,b,c])near(p[1],margin.level,1e-6,'Woodland grade stays at its existing elevation');
  area+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2;
 }
 return area;
}
const marginArea=finishes.reduce((sum,mesh)=>sum+woodlandArea(mesh),0);
assert(marginArea>12&&marginArea<38,'The woodland finish is local to the tree-line edge');
near(woodlandArea(forest)+marginArea,margin.sourceArea,.002,'The woodland surface footprint is conserved');
assert(fit.planting?.estimated===true,'New planting is explicitly indicative');
assert(fit.planting.groups>0&&fit.planting.centres?.length>0,'Planting groups have positions');
assert(fit.planting.batches>0,'Planting has rendered geometry batches');
assert.equal(fit.planting.groups,fit.planting.centres.length,'Every reported planting group has a position');
const plantingMeshes=visible.filter(m=>m.id.startsWith('HOPE-WEST-PLANTING-'));
assert.equal(plantingMeshes.length,fit.planting.batches,'Reported planting batches are actually visible');
const footprints=context.hopeCampusNavigation.mapLayout().buildings.map(b=>b.bounds);
for(const g of fit.planting.centres){
 assert(inside([g.x,g.z]),'New planting centre stays inside the planning fence');
 assert(!footprints.some(b=>g.x>b[0]-g.radius&&g.x<b[1]+g.radius&&g.z>b[2]-g.radius&&g.z<b[3]+g.radius),'Planting does not overlap a model building');
}

// Terrain work must preserve the reviewed gate position and both door states.
assert.equal(boundary.gateMeshes?.length,4,'All original gate assemblies remain registered');
const {a:openingA,b:openingB,center:centre,clearWidth}=boundary.entrance;
const unit=openingA.map((coordinate,index)=>(openingB[index]-coordinate)/clearWidth);
for(const id of boundary.gateMeshes){
 const gate=meshes.find(m=>m.id===id);assert(gate?.v48EntranceGate);
 assert.equal(gate.raw.length,id.includes('-L-')?4104:4536,'Gate mesh geometry is preserved');
 let y0=Infinity,y1=-Infinity;
 for(let i=0;i<gate.raw.length;i+=6){y0=Math.min(y0,gate.raw[i+1]);y1=Math.max(y1,gate.raw[i+1]);
  if(id.endsWith('-CLOSED')){const dx=gate.raw[i]-centre[0],dz=gate.raw[i+2]-centre[1];assert(Math.abs(-dx*unit[1]+dz*unit[0])<.06,'Closed gate remains on the reviewed frontage axis');}}
 near(y0,.06,.001,'Gate lower edge');near(y1,1.90,.001,'Gate top edge');
}
const doors=context.hopeDoorControls,prior=doors.isOpen('entranceGate');audit.nav.eye[1]=1.7;
doors.setStates({entranceGate:true});assert.equal(audit.walkBlocked(...centre),false,'Terrain preserves access through the open gate');
doors.setStates({entranceGate:false});assert.equal(audit.walkBlocked(...centre),true,'Closed gate remains a barrier');
doors.setStates({entranceGate:prior});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-site-boundary-v168.js'),'utf8'),context,{timeout:10000,filename:'hope-site-boundary-v168.js'});
assert.equal(context.hopeSiteBoundary.get().enabled,false,'Boundary overlay remains hidden on fresh load');
console.log('PASS: school ground and tree roots inside the fence, road and shoulder outside, continuous gate approach, default-hidden planning overlay.');
