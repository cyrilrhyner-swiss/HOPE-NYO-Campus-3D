// Exercise both classroom aisles in the production Walk implementation.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('goView,walkBlocked,cutPolyWorld','goView,walkBlocked,moveNavigationEye,cutPolyWorld');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
for(const file of ['hope-photo-b-veranda.js','hope-photo-primary-cabinets.js','hope-photo-primary-boards.js','hope-photo-primary3-reveal.js','hope-photo-final-block-b.js','hope-photo-final-interiors.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),context);
}
const interiors=context.hopeR28Interiors,doors=context.hopeDoorControls;
const inventory=interiors.getInventory();
const rooms=context.hopeClassrooms.getRoomUses().filter(r=>/^P[123]$/.test(r.room));
assert.equal(rooms.length,3);
a.setNavigationMode('walk');
a.state.furniture=true;

function walk(points,label){
 a.nav.eye=[points[0][0],1.85,points[0][1]];
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i],dx=x-points[i-1][0],dz=z-points[i-1][1];
  const steps=Math.ceil(Math.hypot(dx,dz)/.05);
  for(let j=0;j<steps;j++)a.moveNavigationEye(dx/steps,0,dz/steps);
  const [actualX,,actualZ]=a.nav.eye;
  assert(Math.hypot(actualX-x,actualZ-z)<.005,label+' expected '+x+','+z+' and reached '+actualX+','+actualZ);
 }
}
for(const [i,{room,bounds}] of rooms.entries()){
 const [,roomStart]=bounds,roomFurniture=inventory.filter(o=>o.room===room);
 const desks=roomFurniture.filter(o=>o.kind==='pupil-desk'),benches=roomFurniture.filter(o=>o.kind==='pupil-bench');
 assert.equal(desks.length,16);
 assert.equal(benches.length,16);
 const overlaps=(a,b)=>Math.min(a[2],b[2])-Math.max(a[0],b[0])>1e-5&&Math.min(a[3],b[3])-Math.max(a[1],b[1])>1e-5;
 for(const [j,item] of roomFurniture.entries()){
  if(!/^pupil-/.test(item.kind))continue;
  const [x0,z0,x1,z1]=item.bounds;
  assert(x0>=15.2&&x1<=21.65&&z0>=roomStart&&z1<=bounds[3]);
  assert(!roomFurniture.slice(0,j).some(other=>overlaps(item.bounds,other.bounds)),'pupil furniture remains clear of other furniture');
  assert(a.walkBlocked((x0+x1)/2,(z0+z1)/2),'the visual and Walk positions match');
 }
 const tabletop=a.meshes.find(o=>o.id==='R28-EXISTING-'+room+'-pupil-desk');
 assert(tabletop.raw.every(Number.isFinite));
 const [x0,z0,x1,z1]=desks[0].bounds;
 const zSamples=new Set();
 for(let j=0;j<tabletop.raw.length;j+=6){
  const [x,y,z]=tabletop.raw.slice(j,j+3);
  if(x>=x0&&x<=x1&&z>z0+.002&&z<z1-.002&&Math.abs(y-.87)<.00001)zSamples.add(z);
 }
 assert.equal(zSamples.size,4,'the beveled top has two planks');
 assert(zSamples.has(Math.fround(z0+(z1-z0)*.74-.0052)),'the joint sits beside the narrower strip');
 const front='B-front-'+i,rear='B-rear-'+i;
 const entryZ=roomStart+7.084632,exitZ=[12.79,20.98,29.16][i],crossZ=roomStart+1.61;
 doors.setStates({[front]:false,[rear]:false});
 assert(a.walkBlocked(14.9855,entryZ),room+' closed woodland door');
 assert(a.walkBlocked(21.885,exitZ),room+' closed courtyard door');
 doors.setStates({[front]:true,[rear]:true});
 for(const [label,aisleX] of [['window-side',15.51],['central',18.27]]){
  const route=[[14.55,entryZ],[aisleX,entryZ],[aisleX,crossZ],[21.39,crossZ],[21.39,exitZ],[22.32,exitZ]];
  walk(route,room+' '+label+' aisle');
  walk(route.slice().reverse(),room+' '+label+' aisle in reverse');
 }
 const desk=desks[5].bounds,center=[(desk[0]+desk[2])/2,(desk[1]+desk[3])/2];
 assert(a.walkBlocked(...center));
 a.state.furniture=false;
 assert(!a.canRender(tabletop)&&!a.walkBlocked(...center),'hiding furniture clears its visual and collision');
 a.state.furniture=true;
 doors.setStates({[front]:false,[rear]:false});
}
console.log('Primary 1–3: paired furniture, two-plank desk tops, window-side and central aisles, all six doors, and furniture visibility passed.');
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
