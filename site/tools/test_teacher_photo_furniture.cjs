// Cross-view furniture correction with source, inventory and collision checks.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')")).replace("html=html.replace(","html=html.replace('r28IFootprints=[]','r28IFootprints=window.__r28Footprints=[]');html=html.replace(");
harness=harness.replace('i===4?',"scripts[i].includes('function drawCpu()')?").replace('timeout:30000','timeout:90000');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,api=context.hopePhotoCorrectionScene,plain=x=>JSON.parse(JSON.stringify(x));
for(const file of ['hope-photo-building-details.js','hope-photo-teacher-repair.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const originals=a.meshes.map(o=>({o,raw:o.raw,values:Array.from(o.raw||[]),col:Array.from(o.col||[]),hidden:o.hidden})),inventory=plain(context.hopeR28Interiors.getInventory()),footprints=plain(context.__r28Footprints),saved=JSON.stringify(a.v15Store.exportObject().views);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-teacher-furniture.js'),'utf8'),context);
const report=context.hopePhotoTeacherFurniture;assert(report&&report.items.length===9);const find=id=>a.meshes.find(o=>o.id===id),nextInventory=plain(context.hopeR28Interiors.getInventory()),byHandle=Object.fromEntries(nextInventory.map(x=>[x.handle,x])),oldByHandle=Object.fromEntries(inventory.map(x=>[x.handle,x]));
assert.equal(nextInventory.length,inventory.length+1,'one separate low dark cabinet added');assert.equal(byHandle['9FC'].kind,'fridge','real fridge inventory identity retained');
assert(byHandle['9FC'].bounds[0]>21&&byHandle['9FC'].bounds[1]<10,'fridge belongs to the rear-wall group');assert(byHandle['HOPE-B-TEACHER-LOW-CABINET'].bounds[0]<19&&byHandle['HOPE-B-TEACHER-LOW-CABINET'].bounds[1]>11,'low cabinet belongs to window corner');
const body=find('HOPE-PHOTO-B-TEACHER-LOW-DARK-CABINET'),fridge=find('HOPE-PHOTO-B-TEACHER-REAR-FRIDGE'),maxY=o=>Math.max(...Array.from(o.raw).filter((x,i)=>i%6===1));assert(maxY(body)<.8&&maxY(fridge)>1.4,'distinct photographed heights');
const sameTranslated=(next,old,dz)=>{assert.equal(next.length,old.length);for(let i=0;i<next.length;i++)assert.equal(next[i],i%6===2?Math.fround(old[i]+dz):old[i],'existing shape is only translated');};
const oldElectronics=find('R28-EXISTING-teacher_B-electronics'),newElectronics=find('HOPE-PHOTO-B-TEACHER-ELECTRONICS');sameTranslated(newElectronics.raw.slice(216),oldElectronics.raw.slice(216),-2.35);
const oldChairs=find('R28-EXISTING-teacher_B-adult-chair'),newChairs=find('HOPE-PHOTO-B-TEACHER-CHAIRS');sameTranslated(newChairs.raw.slice(0,1728),oldChairs.raw.slice(0,1728),-1.02);sameTranslated(newChairs.raw.slice(1728),oldChairs.raw.slice(1728),-.30);
const collisionByHandle=Object.fromEntries(context.__r28Footprints.map(x=>[x.handle,x]));assert.equal(context.__r28Footprints.length,footprints.length+1,'only the new low cabinet adds a solid footprint');for(const h of ['9FE','9FF','A00'])assert(!collisionByHandle[h],'electronics remain non-colliding');
for(const old of footprints){const current=collisionByHandle[old.handle];assert(current);if(['9FC','9FD','9F9','9FA','9FB','A01','A02'].includes(old.handle))assert.deepEqual(plain(current.bounds),byHandle[old.handle].bounds,'moved solids and inventory agree');else assert.deepEqual(plain(current),old,'unrelated collision entries preserved');}
for(const old of inventory){if(['9FC','9FD','9FE','9F9','9FA','9FB','9FF','A00','A01','A02','A06','A07'].includes(old.handle))continue;assert.deepEqual(byHandle[old.handle],old,'unrelated inventory retained');}
const overlap=(a,b)=>Math.min(a[2],b[2])>Math.max(a[0],b[0])&&Math.min(a[3],b[3])>Math.max(a[1],b[1]);for(const h of ['9FD','9FB','9FA','9F9'])assert(!overlap(byHandle['9FC'].bounds,byHandle[h].bounds),'fridge clears table/chair/desk');
assert(byHandle['9FD'].bounds[1]>byHandle['9FC'].bounds[3]&&byHandle['9F9'].bounds[3]<byHandle['9FC'].bounds[1],'TV/fridge/desk order follows both full originals');
// WA0007 and WA0009 show a bowed top and a low rail joining the front pair.
const tvTop=find('HOPE-PHOTO-B-TEACHER-REAR-TV-TABLE'),tvRest=find('HOPE-PHOTO-B-TEACHER-REAR-TV-TABLE-LEGS-AND-RAIL');
assert(tvTop&&tvRest);
const equal=(a,b,message)=>assert(Math.abs(a-b)<.00001,message);
const limits=raw=>[0,1,2].map(axis=>{
 const values=Array.from(raw).filter((v,i)=>i%6===axis);
 return [Math.min(...values),Math.max(...values)];
});
const [front,z0,back,z1]=byHandle['9FD'].bounds;
const tableRange=limits(tvTop.raw);
equal(tableRange[0][0],front,'bow midpoint keeps the prior front extent');
equal(tableRange[0][1],back,'the edge toward the wall stays at its current station');
equal(tableRange[1][1],.63,'the TV retains its established support height');
equal(tableRange[2][0],z0,'near end fits inside the existing table footprint');
equal(tableRange[2][1],z1,'far end fits inside the existing table footprint');
for(const end of [z0,z1]){
 const edge=Array.from(tvTop.raw).filter((v,i)=>i%6===0&&Math.abs(tvTop.raw[i+2]-end)<.00001);
 equal(Math.min(...edge)-front,.105,'front edge recedes at both ends');
}
const legAtLowZ=limits(tvRest.raw.slice(216,432)),legAtHighZ=limits(tvRest.raw.slice(648,864));
const rail=limits(tvRest.raw.slice(864));
for(const leg of [legAtLowZ,legAtHighZ]){
 assert(rail[0][0]>leg[0][0]&&rail[0][1]<leg[0][1],'rail reaches each leg within its thickness');
 assert(rail[1][0]>leg[1][0]&&rail[1][1]<leg[1][1],'rail sits below the top and above the floor');
 equal(leg[1][1],tableRange[1][0],'legs meet the underside');
}
assert(rail[2][0]<legAtLowZ[2][1]&&rail[2][1]>legAtHighZ[2][0],'rail joins the front leg pair');

// A's photo places its bench between the table and door/window-wall aisle.
// Preserve both real forms and their combined envelope rather than inventing
// a new table size, bench length, object count or circulation footprint.
assert.equal(report.teacherA.source,'wa27_0005');assert.equal(report.teacherA.items.length,4);
const oldATable=find('R28-EXISTING-teacher_A-teacher-table'),oldABench=find('R28-EXISTING-teacher_A-bench'),oldASmall=find('R28-EXISTING-teacher_A-small-items'),aTable=find('HOPE-PHOTO-A-TEACHER-TABLE'),aBench=find('HOPE-PHOTO-A-TEACHER-AISLE-BENCH'),aSmall=find('HOPE-PHOTO-A-TEACHER-SMALL-ITEMS');
const exactXTranslation=(next,old,dx)=>{assert.equal(next.length,old.length);for(let i=0;i<next.length;i++)assert.equal(next[i],i%6===0?Math.fround(old[i]+dx):old[i],'A furniture form, normals and other coordinates remain exact');};
exactXTranslation(aTable.raw,oldATable.raw,.53);exactXTranslation(aBench.raw,oldABench.raw,-.90);exactXTranslation(aSmall.raw.slice(0,432),oldASmall.raw.slice(0,432),.53);
assert.deepEqual(Array.from(aSmall.raw.slice(432)),Array.from(oldASmall.raw.slice(432)),'bookshelf item stays exactly in place');
for(const h of ['A01','A02','A06','A07']){assert.equal(byHandle[h].kind,oldByHandle[h].kind,'A item identity retained');assert.equal(byHandle[h].room,'teacher_A');}
for(const h of ['A06','A07','A08'])assert(!collisionByHandle[h],'A small items retain non-colliding roles');
const oldAEnvelope=[Math.min(oldByHandle.A01.bounds[0],oldByHandle.A02.bounds[0]),Math.min(oldByHandle.A01.bounds[1],oldByHandle.A02.bounds[1]),Math.max(oldByHandle.A01.bounds[2],oldByHandle.A02.bounds[2]),Math.max(oldByHandle.A01.bounds[3],oldByHandle.A02.bounds[3])],aEnvelope=[Math.min(byHandle.A01.bounds[0],byHandle.A02.bounds[0]),Math.min(byHandle.A01.bounds[1],byHandle.A02.bounds[1]),Math.max(byHandle.A01.bounds[2],byHandle.A02.bounds[2]),Math.max(byHandle.A01.bounds[3],byHandle.A02.bounds[3])];
aEnvelope.forEach((v,i)=>assert(Math.abs(v-oldAEnvelope[i])<1e-5,'combined A furniture footprint remains unchanged'));
assert(byHandle.A02.bounds[2]<byHandle.A01.bounds[0],'A bench is now on the low-X aisle side of the table');assert(Math.abs(byHandle.A01.bounds[0]-byHandle.A02.bounds[2]-.25)<1e-5,'A table/bench gap remains 0.25 m');
for(const h of ['A06','A07']){const b=byHandle[h].bounds,t=byHandle.A01.bounds;assert(b[0]>=t[0]&&b[2]<=t[2]&&b[1]>=t[1]&&b[3]<=t[3],'table objects stay on moved table');}
assert(!overlap(byHandle.A01.bounds,byHandle.A03.bounds)&&!overlap(byHandle.A02.bounds,byHandle.A03.bounds),'table and bench clear the unchanged bookshelf');
for(const s of originals){assert.equal(s.o.raw,s.raw);assert.deepEqual(Array.from(s.o.raw||[]),s.values,'source vertices unchanged');assert.deepEqual(Array.from(s.o.col||[]),s.col,'source colours unchanged');if(!report.retired.includes(s.o.id))assert.equal(s.o.hidden,s.hidden,'unrelated mesh visibility retained');}
for(const id of report.made){const o=find(id),isA=id.startsWith('HOPE-PHOTO-A-');assert(o.v28Furniture&&o.v28Room===(isA?'teacher_A':'teacher_B')&&o.v14Building===(isA?'A':'B')&&!o.roof&&!o.photoOnly);for(const v of o.raw)assert(Number.isFinite(v));}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved);const count=a.meshes.length;context.HopePhotoTeacherFurniture.init(api);assert.equal(a.meshes.length,count,'idempotent');
console.log(JSON.stringify({pass:true,distinctCornerCabinetAndRearFridge:true,movedSolidFootprints:7,curvedTvTableAndSupportRail:true,electronicsRemainNonColliding:true,chairAndDeskElectronicsFormsExact:true,aTableBenchOrderCorrectedWithinSameEnvelope:true,aFurnitureFormsAndCountsRetained:true,sourceAndCameraRecordsRetained:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
