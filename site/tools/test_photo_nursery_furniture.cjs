// Compare the furniture installed in the actual scene in October and May.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('goView,walkBlocked,cutPolyWorld','goView,walkBlocked,moveNavigationEye,cutPolyWorld');
const checks=String.raw`
const assert=require('node:assert/strict');
const a=context.__audit,interiors=context.hopeR28Interiors;
const photoKeys=['nursery74','nursery76','nursery78'];
const originalCameras=JSON.stringify(a.v15Store.exportObject().views);
const inventory=()=>JSON.parse(JSON.stringify(interiors.getInventory()));
const item=(room,kind)=>inventory().filter(e=>e.room===room&&e.kind===kind);
const controls=context.hopePhotoCorrectionScene;
for(const file of ['hope-photo-a-veranda-repair.js','hope-photo-b-veranda.js','hope-photo-a-veranda-landing.js','hope-photo-final-block-a.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
}
const src=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-nursery-furniture.js'),'utf8');
vm.runInContext(src,context);
const report=context.hopeNurseryFurniture;
assert.equal(report.rooms.length,2);
assert.equal(report.activeLayout(),'October chair storage');
const palettes=['#b74635','#c6a34b','#395f4c','#78a5a6'];
const mesh=(room,color)=>a.meshes.find(m=>m.id==='R28-EXISTING-'+room+'-'+color);
const fingerprint=room=>palettes.map(color=>require('node:crypto').createHash('sha256').update(Buffer.from(mesh(room,color).raw.buffer)).digest('hex')).join('/');
const stored=fingerprint('nursery_baby'),middle=fingerprint('nursery_middle');
function overlaps(a,b){
 return Math.min(a[2],b[2])-Math.max(a[0],b[0])>.001&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>.001;
}
const [babyCase,middleCase]=report.cases;
assert.deepEqual(Array.from(babyCase.sources),['nursery76','nursery78','oct26_a_baby']);
assert.deepEqual(Array.from(middleCase.sources),['oct26_a_middle']);
assert(babyCase.height+.13-babyCase.board.top>.12,'the timber panel is visibly shorter than the green body');
assert.equal(middleCase.board,null,'only the Baby views support a separate timber panel');
const babyCaseMeshes=babyCase.meshes.map(id=>a.meshes.find(o=>o.id===id));
const timber=babyCaseMeshes.find(o=>o.id.endsWith('-TIMBER-PANEL'));
assert(timber.raw.length===12*18&&babyCaseMeshes.some(o=>o.id.endsWith('-TIMBER-NOTE')));
assert(babyCaseMeshes.some(o=>o.id.endsWith('-FOLDED-PAPER'))&&babyCaseMeshes.some(o=>o.id.endsWith('-PAPER-TAPE')));
const window=a.meshes.find(o=>o.id==='EX-A-V12-REAR-WALL-WINDOW-1-BATCH-GLAZING');
const windowEnd=Math.max(...window.raw.filter((_,i)=>i%6===2));
assert(babyCase.board.z[0]>windowEnd+.02,'the additional panel stops past the window sash');
const deskTop=a.meshes.find(o=>o.id==='V36-NURSERY-TEACHER-DESK-0-TOP');
const deskEnd=Math.max(...deskTop.raw.filter((_,i)=>i%6===2));
assert(babyCase.bounds[1]-deskEnd>.4,'the timber panel stays clear of the photographed desk');
assert(babyCaseMeshes.every(o=>o.raw.every(Number.isFinite)&&a.canRender(o)));
a.state.furniture=false;assert(babyCaseMeshes.every(o=>!a.canRender(o)));a.state.furniture=true;
for(const r of report.rooms){
 assert.equal(r.chairs,24);assert.equal(r.tables,6);
 const furniture=item(r.room,'child-chair'),surfaces=r.storedSupports;
 for(const chair of furniture){
  const [x0,z0,x1,z1]=chair.bounds;
  const x=(x0+x1)/2,z=(z0+z1)/2;
  assert(surfaces.some(b=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]),'stowed chair lies on a storage table');
  assert(a.walkBlocked(x,z),'stowed furniture has collision');
 }
 const toggled=mesh(r.room,palettes[0]),mid=r.storedSupports[1];
 const px=(mid[0]+mid[2])/2,pz=(mid[1]+mid[3])/2;
 assert(a.walkBlocked(px,pz));a.state.furniture=false;
 assert.equal(a.canRender(toggled),false);assert.equal(a.walkBlocked(px,pz),false);
 a.state.furniture=true;assert(a.walkBlocked(px,pz));
 const cupboard=item(r.room,'cupboard').find(c=>c.handle.startsWith('PHOTO-'));
 assert(cupboard);assert(!furniture.some(c=>overlaps(c.bounds,cupboard.bounds)));
 const extra=item(r.room,'nursery-activity-table');
 assert.equal(extra.length,2);for(const extraTable of extra)assert(surfaces.some(b=>b.every((v,i)=>Math.abs(v-extraTable.bounds[i])<1e-6)));
 const desk=context.hopeV36ClassroomEnvelope.getReport().teacherDesks.rooms.includes(r.room);
 assert(desk,'paired V36 teacher desk retained');
 for(const c of palettes)assert(mesh(r.room,c).raw.every(Number.isFinite));
}
for(const key of photoKeys){
 a.openCompare(key);
 assert.equal(report.activeLayout(),'May classroom use');
 assert.notEqual(fingerprint('nursery_baby'),stored);
 assert.equal(fingerprint('nursery_middle'),middle);
 const chairs=item('nursery_baby','child-chair'),cabinet=item('nursery_baby','cupboard').at(-1);
 assert(!chairs.some(c=>overlaps(c.bounds,cabinet.bounds)));
 assert.equal(chairs.length,24);
 assert.equal(item('nursery_baby','nursery-activity-table').length,2,'CAD furniture inventory is not duplicated on camera changes');
 a.closeCompare();assert.equal(report.activeLayout(),'October chair storage');
 assert.equal(fingerprint('nursery_baby'),stored);
 const supports=report.rooms[0].storedSupports;for(const e of item('nursery_baby','nursery-activity-table'))assert(supports.some(b=>b.every((v,i)=>Math.abs(v-e.bounds[i])<1e-6)));
}
const pads=a.meshes.filter(o=>o.hopeNurseryFloorPad);
assert.equal(pads.length,3);
const babyPad=pads.find(o=>o.v28Room==='nursery_baby');
const fabrics=a.meshes.filter(o=>o.id.endsWith('-DRAPED-CLOTH'));
assert.equal(fabrics.length,1);
const papers=a.meshes.find(o=>o.id==='V36-NURSERY-TEACHER-DESK-0-PAPERS');
a.openCompare('nursery76');assert(babyPad.hidden&&fabrics[0].hidden&&!papers.hidden);
assert(pads.every(o=>!o.hopeMeasuredSurface),'Fast starts without the scanned fabric textures');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-measured-materials.js'),'utf8'),context);
a.openCompare('oct26_a_baby');assert(!babyPad.hidden&&!fabrics[0].hidden&&papers.hidden);
for(const o of pads){
 assert.equal(o.hopeMeasuredSurface.tile.key,o.hopeNurseryFloorPad.tile);
 assert.equal(o.hopeMeasuredSurface.mode,2);assert(o.raw.every(Number.isFinite));
 const desk=report.teacherDesks.find(d=>d.room===o.v28Room);
 assert(desk&&desk.frame==='metal sled');
 const pad=report.floorPads.find(d=>o.id==='HOPE-PHOTO-'+d.id+'-FLOOR-PAD');
 const [cx,cz]=pad.outline.reduce((a,p)=>[a[0]+p[0]/pad.outline.length,a[1]+p[1]/pad.outline.length],[0,0]);
 assert.equal(a.walkBlocked(cx,cz),false,'floor covers remain walkable');
 a.state.furniture=false;assert.equal(a.canRender(o),false);a.state.furniture=true;
}
for(const [i,desk] of report.teacherDesks.entries()){
 const parts=['TOP','LEGS','FRONT'].map(k=>a.meshes.find(o=>o.id==='V36-NURSERY-TEACHER-DESK-'+i+'-'+k));
 assert.equal(parts[1].v8Material,9);assert.equal(parts[0].v8Material,6);
 assert(parts[0].raw.some((v,j)=>j%6===1&&Math.abs(v-desk.rail)<1e-5),'raised timber rail');
 assert(parts.every(o=>o.raw.every(Number.isFinite)));
}
a.closeCompare();
assert(!a.walkBlocked(53.415,15.685),'outside the rounded edge in Baby Class');
assert(!a.walkBlocked(53.415,23.375),'outside the rounded edge in Middle Class');
const topRoom='nursery_top',writingDesks=item(topRoom,'nursery-writing-desk'),benches=item(topRoom,'nursery-bench');
assert(writingDesks.length>0&&writingDesks.length===benches.length);
assert.equal(item(topRoom,'nursery-round-table').length,0);
assert.equal(item(topRoom,'child-chair').length,0);
const bench=mesh(topRoom,'nursery-bench');
assert(bench.raw.some((v,i)=>i%6===1&&Math.abs(v-.7125)<.00001),'the bench includes a raised back');
for(const {bounds:[x0,z0,x1,z1]} of [...writingDesks,...benches]){
 assert(a.walkBlocked((x0+x1)/2,(z0+z1)/2),'Top Class desks and benches block their own footprint');
}
a.state.furniture=false;
assert(!a.canRender(bench));
const [x0,z0,x1,z1]=benches[0].bounds;
assert(!a.walkBlocked((x0+x1)/2,(z0+z1)/2),'furniture toggle clears the bench collision');
a.state.furniture=true;

const doors=context.hopeDoorControls;
const routes=[
 [[52.1,16.4465],[53.18,16.4465],[54.4337,13.785],[57.8537,10.365],[58.43,10.02],[59.32,10.02]],
 [[52.1,24.781],[53.18,24.781],[53.18,24.85],[56.3,24.85],[56.3,18.3],[58.43,18.3],[58.43,18.21],[59.32,18.21]],
 [[52.1,26.1163],[54.82,26.1163],[54.82,31.62],[57.45,31.62],[57.45,32.88],[59.32,32.88]]
];
function walkRoute(route,index,label){
 const front='A-front-'+(2-index),rear='A-rear-'+index;
 doors.setStates({[front]:false,[rear]:false});
 assert(a.walkBlocked(52.489,route[0][1]),label+' closed front door');
 assert(a.walkBlocked(58.969,route.at(-1)[1]),label+' closed rear door');
 doors.setStates({[front]:true,[rear]:true});
 a.setNavigationMode('walk');
 for(const points of [route,route.slice().reverse()]){
  a.nav.eye=[points[0][0],1.85,points[0][1]];
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i],dx=x-points[i-1][0],dz=z-points[i-1][1];
   const steps=Math.ceil(Math.hypot(dx,dz)/.025);
   for(let j=0;j<steps;j++)a.moveNavigationEye(dx/steps,0,dz/steps);
   assert(Math.hypot(x-a.nav.eye[0],z-a.nav.eye[2])<.005,label+' expected '+x+','+z+' and reached '+a.nav.eye[0]+','+a.nav.eye[2]);
  }
 }
 doors.setStates({[front]:false,[rear]:false});
 a.setNavigationMode('orbit');
}
routes.forEach((route,i)=>walkRoute(route,i,'October nursery '+(i+1)));
a.openCompare('nursery76');
assert(!a.walkBlocked(53.135,11.075),'outside the rounded edge in May');
walkRoute([[52.1,16.4465],[53.18,16.4465],[53.18,15.25],[56.70,15.25],[56.70,10.13],[58.43,10.13],[58.43,10.02],[59.32,10.02]],0,'May Baby Class');
a.closeCompare();
const meshCount=a.meshes.length;
vm.runInContext(src,context);assert.equal(a.meshes.length,meshCount,'installation is idempotent');
assert.equal(JSON.stringify(a.v15Store.exportObject().views),originalCameras);
console.log('Nursery furniture, May and October arrangements, round-table clearance, Top Class bench backs, routes through all six classroom doors, Fast/Full fabrics and saved cameras passed.');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
