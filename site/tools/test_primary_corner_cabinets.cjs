// Exercise the active source scene, not retired CAD comments or photo labels.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
const source=a.meshes.map(o=>({o,raw:o.raw,values:Array.from(o.raw),col:Array.from(o.col),hidden:o.hidden})),saved=JSON.stringify(a.v15Store.exportObject().views);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-primary-cabinets.js'),'utf8'),context);
const report=context.hopePhotoPrimaryCabinets;assert(report);assert.equal(report.records.length,3);
const bounds=o=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],o.raw[i+j]);hi[j]=Math.max(hi[j],o.raw[i+j]);}return {lo,hi};};
const starts={P1:11.938603,P2:20.125735,P3:28.312868},ends={P1:19.925735,P2:28.112868,P3:36.3};let vertices=0;
for(const r of report.records){assert(Math.abs((r.opposite?r.bounds[0]-15.2:21.65-r.bounds[2])-.04)<1e-6,'cupboard backs sit close to the window wall');assert(Math.abs((r.opposite?r.bounds[1]-starts[r.room]:ends[r.room]-r.bounds[3])-.04)<1e-6,'cupboard side sits in the end-wall corner');
 const original=source.find(s=>s.o.id===r.source[0]),ob=bounds(original.o),body=a.meshes.find(o=>o.id===r.meshes[0]),nb=bounds(body);
 for(const j of [0,2]){const expected=r.rotated?(j===0?2:j===2?0:1):j;assert(Math.abs((nb.hi[j]-nb.lo[j])-(ob.hi[expected]-ob.lo[expected]))<1e-5,'source dimensions preserved, including P2 quarter-turn');}
 const expectedTop={P1:2.59,P2:2.54,P3:2.39}[r.room];
 assert(Math.abs(nb.lo[1]-.13)<1e-5&&Math.abs(nb.hi[1]-expectedTop)<1e-5,'head raised relative to photographed window, base on floor');
 assert(r.trim.length>0&&r.trim.every(id=>a.meshes.some(o=>o.id===id&&o.v28Furniture&&o.v28Room===r.room)));
 for(let k=0;k<r.meshes.length;k++){const o=a.meshes.find(m=>m.id===r.meshes[k]),s=source.find(m=>m.o.id===r.source[k]);assert(!o.hidden&&o.v28Furniture&&o.v28Room===r.room);assert.deepEqual(Array.from(o.col),k===0?[.388,.537,.389]:s.col);assert.equal(o.v8Material,s.o.v8Material);assert.equal(o.raw.length,s.raw.length);
  for(let i=0;i<o.raw.length;i+=6){assert(o.raw[i]>15.2&&o.raw[i]<21.65,'within classroom X');assert(o.raw[i+2]>ends[r.room]-7.98&&o.raw[i+2]<ends[r.room],'within classroom Z');vertices++;}
 }
 if(!r.added)for(const id of r.source)assert(a.meshes.find(o=>o.id===id).hidden,'old cupboard render retired');
}
// These corners are beyond the last glazing aperture; cupboards cannot cover
// a door or window. The high-Z classroom doors are on the opposite X wall.
for(const r of report.records){const glazing=a.meshes.filter(o=>!o.hidden&&/WINDOW|GLAZ/i.test(o.id)&&o.raw?.length).map(bounds).filter(b=>(r.opposite?b.lo[0]<15.4&&b.hi[0]>14.8:b.lo[0]<21.8&&b.hi[0]>21.5)&&b.hi[1]>.4&&b.lo[1]<2.3&&b.lo[2]<ends[r.room]&&b.hi[2]>ends[r.room]-7.98);assert(glazing.every(b=>b.hi[2]<r.bounds[1]||b.lo[2]>r.bounds[3]),'corner placement does not stand over window glazing '+r.room);}
assert.equal(typeof context.hopeR28Interiors.setFurnitureFootprint,'function','real furniture obstacle API is present');

// October Primary 3 shows the round F85 table's pale top and red frame.
const round=context.hopeR28Interiors.getInventory().filter(item=>item.handle==='F85');
assert.equal(round.length,1,'registration keeps the one original plan item');
assert.equal(round[0].room,'P3');
for(const [i,expected] of [20.58,35.08,21.22,35.72].entries())assert(Math.abs(round[0].bounds[i]-expected)<1e-5);
const frameMesh=a.meshes.find(o=>o.id==='R28-EXISTING-P3-round-teacher-table');
const paleTop=a.meshes.find(o=>o.id==='R28-EXISTING-P3-round-teacher-table-top');
assert(frameMesh&&paleTop&&frameMesh.col[0]>2*frameMesh.col[1]&&Math.min(...paleTop.col)>.75);
const frameBounds=bounds(frameMesh),topBounds=bounds(paleTop);
assert(Math.abs(frameBounds.lo[1]-.13)<1e-5,'the frame actually reaches the room floor');
assert(Math.abs(topBounds.lo[1]-.87)<1e-5&&Math.abs(topBounds.hi[1]-.87)<1e-5,'the existing tabletop height is unchanged');
for(let i=0;i<frameMesh.raw.length;i+=6){
 if(frameMesh.raw[i+1]>.83-1e-5)continue;
 assert(Math.hypot(frameMesh.raw[i]-20.9,frameMesh.raw[i+2]-35.4)<.32,'the inset legs stay inside the tabletop footprint');
}
for(const piece of [frameMesh,paleTop])assert(piece.v28Furniture&&piece.v28Room==='P3'&&!piece.hidden);

const inventory=context.hopeR28Interiors.getInventory();for(const r of report.records){const item=inventory.find(i=>i.handle===r.handle);assert(item&&item.room===r.room);assert.deepEqual(Array.from(item.bounds),Array.from(r.bounds),'walking footprint and inventory move with cupboard');}
const move=report.deskClearance;assert(move&&move.handle==='A45');assert(Math.abs(move.translation[0]+.45)<1e-8);assert(Math.abs(move.gapToCupboard-.16)<1e-4,'P1 cupboard and teacher table have a 160 mm physical gap');
const table=a.meshes.find(o=>o.id===move.mesh),priorTable=source.find(s=>s.o.id===move.source),tb=bounds(table),oldTb=bounds(priorTable.o);
for(let i=0;i<table.raw.length;i+=6){assert(Math.abs(table.raw[i]-priorTable.raw[i]+.45)<1e-5);for(let j=1;j<6;j++)assert.equal(table.raw[i+j],priorTable.raw[i+j],'teacher table dimensions, height and normals retained');}
assert.deepEqual(Array.from(table.col),priorTable.col);assert.deepEqual(Array.from(inventory.find(i=>i.handle==='A45').bounds),Array.from(move.bounds));
const overlap=(x,y)=>Math.min(x[2],y[2])-Math.max(x[0],y[0])>1e-5&&Math.min(x[3],y[3])-Math.max(x[1],y[1])>1e-5;
assert(!overlap(move.bounds,report.records[0].bounds),'teacher desk cannot intersect cupboard');
for(const item of inventory.filter(i=>i.room==='P1'&&/^pupil-/.test(i.kind)))assert(!overlap(move.bounds,item.bounds),'clearance nudge does not overlap pupil furniture');
for(const s of source){assert.equal(s.o.raw,s.raw,'source buffer retained');assert.deepEqual(Array.from(s.o.raw),s.values);assert.deepEqual(Array.from(s.o.col),s.col);if(!/R28-EXISTING-P[12]-cupboard/.test(s.o.id)&&s.o.id!=='R28-EXISTING-P1-teacher-desk')assert.equal(s.o.hidden,s.hidden,'all other objects untouched');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'saved cameras untouched');
console.log(JSON.stringify({pass:true,cupboards:3,corners:report.records.map(r=>({room:r.room,bounds:r.bounds})),vertices,teacherDeskClearance_m:move.gapToCupboard,noPupilOverlap:true,sourceAndViewsPreserved:true}));

// P2's labelled October photo supplies a small rectified board-only crop.
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const board=a.meshes.find(o=>o.id==='R28-EXISTING-P2-blackboard');
const before=Array.from(board.raw);
load('hope-photo-primary-boards.js');
const boards=context.hopePrimaryBoardPrints;
const p2=boards.find(r=>r.room==='P2');
assert.equal(boards.length,3);
assert.equal(p2.source,'oct26_b_p2');
const spec=context.hopeR28Interiors.getReport().primaryBoardEvidence.find(r=>r.room==='P2');
const [x0,y0,z,x1,y1]=spec.bounds;
const chalk=p2.parts.map(id=>a.meshes.find(o=>o.id===id));
assert(chalk.length>=4&&chalk.every(o=>o.raw.length&&!o.hopeMeasuredSurface),'Fast uses the sampled tone geometry without texture decoding');
for(const mesh of chalk){
 assert.equal(mesh.hopeTeachingPrint.key,'boardP2');
 assert(mesh.raw.every(Number.isFinite));
 const b=bounds(mesh);
 assert(b.lo[0]>=x0-1e-5&&b.hi[0]<=x1+1e-5&&b.lo[1]>=y0-1e-5&&b.hi[1]<=y1+1e-5);
 assert(b.lo[2]>z&&b.hi[2]<z+.03,'surface lies immediately in front of the observed end-wall board');
}
load('hope-photo-measured-materials.js');
const tile=chalk[0].hopeMeasuredSurface?.tile;
assert(tile&&tile.width===512&&tile.height===128);
assert(chalk.every(o=>o.hopeMeasuredSurface.tile===tile&&o.hopeMeasuredSurface.mode===5));
assert.deepEqual(Array.from(board.raw),before,'original board retained without resizing or moving');
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved);

// The separate blue panel in the P2 and WA0016 originals leans inside the
// room in front of a fixed wide window. It is not another modeled opening.
for(const camera of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-final-camera.js','hope-photo-camera-reviewed.js'])load(camera);
const canvas=ids.get('view');canvas.clientWidth=800;canvas.clientHeight=600;
a.openCompare('oct26_b_p2');
const snapshotPose=()=>JSON.stringify(context.hopeCameraFitBridge.state().pose,(key,value)=>key==='updatedAt'?undefined:value);
const poseBefore=snapshotPose();
const inventoryBefore=JSON.stringify(context.hopeR28Interiors.getInventory());
const egressBefore=JSON.stringify(context.hopeEvacuationScene.existingData());
const doorStatesBefore=JSON.stringify(context.hopeDoorControls.getState());
const airflowBefore=JSON.stringify(context.hopeAirflowScene.data());
const walkProbes=[[21.2,26.57],[21.36,26.1],[20.9,25.9],[15.19,27.2]];
const walkingBefore=walkProbes.map(([x,z])=>a.walkBlocked(x,z));
const fixedOpening=a.meshes.filter(o=>o.id.startsWith('EX-B-V12-REAR-WALL-WINDOW-3-')).map(o=>[o,o.raw]);
load('hope-photo-final-interiors.js');
const panel=context.hopePhotoFinalInteriors.primaryPanel;
assert.equal(panel.room,'P2');
assert.deepEqual(Array.from(panel.sources),['oct26_b_p2','wa27_0016']);
const [frame,sheet]=panel.meshes.map(id=>a.meshes.find(o=>o.id===id));
assert(frame&&sheet);
const windowBounds=bounds(a.meshes.find(o=>o.id===panel.window));
const panelBounds=bounds(frame),sheetBounds=bounds(sheet);
assert(panelBounds.lo[0]>21.15&&panelBounds.hi[0]<windowBounds.lo[0]);
assert(panelBounds.lo[2]>windowBounds.lo[2]&&panelBounds.hi[2]<windowBounds.hi[2]);
assert(Math.abs(panelBounds.lo[1]-.13)<1e-5,'resting on the room floor');
assert(sheetBounds.lo[1]<windowBounds.lo[1]&&sheetBounds.hi[1]>windowBounds.lo[1]);
assert(sheetBounds.hi[1]<panelBounds.hi[1]-.9,'upper part remains open between the bars');
for(const mesh of [frame,sheet])assert(mesh.raw.every(Number.isFinite)&&mesh.v28Furniture&&mesh.v28Room==='P2'&&mesh.v14Building==='B');
a.drawCpu();
const tops=[];
for(let i=0;i<frame.raw.length;i+=6)if(frame.raw[i+1]>2.24)tops.push(a.screenPoint(frame.raw.slice(i,i+3)));
assert(tops.length>0&&tops.every(p=>p&&p.x>174&&p.x<256&&p.y>421&&p.y<451),'panel head falls in the photographed P2 window region');
assert.equal(snapshotPose(),poseBefore);
assert.equal(JSON.stringify(context.hopeR28Interiors.getInventory()),inventoryBefore);
assert.equal(JSON.stringify(context.hopeEvacuationScene.existingData()),egressBefore);
assert.equal(JSON.stringify(context.hopeDoorControls.getState()),doorStatesBefore);
assert.equal(JSON.stringify(context.hopeAirflowScene.data()),airflowBefore);
assert.deepEqual(walkProbes.map(([x,z])=>a.walkBlocked(x,z)),walkingBefore);
for(const [opening,raw] of fixedOpening)assert.equal(opening.raw,raw);
console.log('Primary 2 loose panel passed: photo registration, floor contact, separate opening, unchanged camera, walking, airflow and exit data.');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
