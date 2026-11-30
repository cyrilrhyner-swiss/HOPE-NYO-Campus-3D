// Walk complete routes in the actual support-building scene, including deferred repairs.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('goView,walkBlocked,cutPolyWorld','goView,walkBlocked,moveNavigationEye,cutPolyWorld');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,doors=context.hopeDoorControls;
const repairs=['hope-photo-passage-ground.js','hope-photo-a-veranda-repair.js','hope-photo-b-veranda.js',
 'hope-photo-a-veranda-landing.js','hope-photo-building-details.js','hope-photo-teacher-repair.js',
 'hope-photo-teacher-furniture.js','hope-photo-door-angles.js','hope-photo-teacher-b-reveal.js',
 'hope-photo-kitchen-apron.js','hope-photo-final-block-a.js','hope-photo-final-block-b.js',
 'hope-photo-final-interiors.js','hope-photo-final-kitchen.js','hope-photo-kitchen-corner-details.js'];
const cameras=JSON.stringify(a.v15Store.exportObject().views);
for(const file of repairs)vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
assert.equal(JSON.stringify(a.v15Store.exportObject().views),cameras);
a.state.furniture=true;
a.state.trees=false;

function spawn([x,z]){
 a.setNavigationMode('fly');
 a.nav.eye=[x,2,z];
 a.setNavigationMode('walk');
}
function walk(points,label){
 spawn(points[0]);
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i],dx=x-points[i-1][0],dz=z-points[i-1][1];
  const steps=Math.ceil(Math.hypot(dx,dz)/.05);
  for(let j=0;j<steps;j++)a.moveNavigationEye(dx/steps,0,dz/steps);
  assert(Math.hypot(x-a.nav.eye[0],z-a.nav.eye[2])<.006,label+' expected '+x+','+z+' and reached '+a.nav.eye[0]+','+a.nav.eye[2]);
 }
}
function route(keys,threshold,points,label){
 const set=open=>doors.setStates(Object.fromEntries(keys.map(key=>[key,open])));
 set(false);
 spawn(points[0]);
 assert(a.walkBlocked(...threshold),label+' closed door stops Walk');
 set(true);
 walk(points,label);
 walk(points.slice().reverse(),label+' in reverse');
 set(false);
}

assert.equal(context.hopePhotoTeacherFurniture.teacherA.source,'wa27_0005');
assert(context.hopePhotoFinalInteriors?.teacherB);
route(['teacher-A'],[55.92,34.56],[[55.34,34.56],[56.60,34.56],[56.60,36.48]],'Block A teacher-room aisle');
route(['teacher-B'],[18.62,9.004],[[18.05,9.004],[18.73,9.004],[19.65,9.004],[19.65,10.42],[20.68,10.42]],'Block B teacher-room desk and TV aisle');
doors.setStates({'teacher-B':true});
walk([[18.05,9.004],[18.73,9.004]],'Block B threshold');
assert(Math.abs(a.nav.eye[1]-1.72-.13)<.001,'Block B office sits on its actual floor at the threshold');
doors.setStates({'teacher-B':false});
for(const item of context.hopeR28Interiors.getInventory().filter(i=>['A01','A02','9F9','9FC','9FD'].includes(i.handle))){
 const [x0,z0,x1,z1]=item.bounds;
 spawn([(x0+x1)/2,(z0+z1)/2]);
 assert(a.walkBlocked(a.nav.eye[0],a.nav.eye[2]),'teacher-room furniture remains solid');
}

const currentKitchen=context.hopePhotoFinalKitchen.repairs;
const table=currentKitchen.worktable;
assert.equal(table.source,'wa27_0022');
const overlap=(a,b)=>Math.min(a[2],b[2])>Math.max(a[0],b[0])&&Math.min(a[3],b[3])>Math.max(a[1],b[1]);
assert(!overlap(table.footprint,table.side.footprint),'the tables have separate footprints');
for(const worktable of [table,table.side]){
 const top=a.meshes.find(o=>o.id===worktable.top),frame=a.meshes.find(o=>o.id===worktable.frame);
 const [x0,z0,x1]=worktable.footprint,point=[(x0+x1)/2,z0+.03];
 spawn(point);
 assert([top,frame].every(o=>a.canRender(o)&&o.raw.every(Number.isFinite)));
 assert(a.walkBlocked(...point),'the visible worktable stops the walker');
 a.state.furniture=false;
 assert(!a.canRender(top)&&!a.canRender(frame)&&!a.walkBlocked(...point),'hiding '+worktable.top+' clears its collision');
 a.state.furniture=true;
}
for(const x of [-5.05,-3.35]){
 spawn([x,53.11]);
 assert(a.walkBlocked(x,53.11),'the cooking vessels block walking through their centres');
 assert(a.walkBlocked(x,52.22),'low visible plinth still blocks a ground-level walk');
}
assert(!a.walkBlocked(-5.98,52.19),'the rounded plinth does not block an empty diagonal corner');
route(['kitchen-double-L','kitchen-double-R'],[-5.84,45.09],
 [[-5.84,44.55],[-5.84,46.02],[-5.84,51.87],[-2.32,51.87],[-2.32,52.72],[-2.17,52.72],[-2.17,53.35]],
 'front kitchen entry to both tables');
route(['kitchen-west'],[-11.605,53.075],
 [[-12.09,53.075],[-10.25,53.075],[-10.25,51.87],[-5.05,51.87]],'side kitchen entry to cooking area');

assert.equal(context.hopeStoragePartition.roomCount,2);
route(['storage-front'],[56.15,2.62],[[56.15,2.33],[56.15,3.97],[55.12,3.97],[55.12,4.80]],'front storage entry to left room');
route(['storage-rear-0'],[55.12,6.84],[[55.12,7.46],[55.12,4.80]],'rear storage entry to left room');
route(['storage-rear-1'],[58.68,6.84],[[58.68,7.46],[58.68,4.80],[57.45,4.80]],'rear storage entry to right room');
spawn([55.85,4.8]);
a.moveNavigationEye(2,0,0);
assert(a.nav.eye[0]<56.67,'the two storage rooms remain separated by the divider');
console.log('Both teacher rooms, the cooking area and worktables, both storage bays, and their open and closed doors passed.');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
