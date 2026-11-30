const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
const load=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',name),'utf8'),context);
load('hope-photo-roof-details.js');
const raw=a.meshes.map(o=>({o,raw:o.raw,col:JSON.stringify(o.col),hidden:o.hidden})),saved=JSON.stringify(a.v15Store.exportObject().views);
const doors=JSON.stringify(context.hopeDoorControls.getState());
load('hope-photo-room-cables.js');
const report=context.hopePhotoRoomCableEvidence;assert.equal(report.retired.length,8);assert.equal(report.primary.length,3);
for(const id of ['V52-B-CLASSROOM-REPRESENTATIVE-HIGH-LINE','V52-B-CLASSROOM-REPRESENTATIVE-FITTING','V52-A-TEACHER-VERTICAL-CABLE','V52-A-TEACHER-HIGH-WIRE'])assert(a.meshes.find(o=>o.id===id).hidden,id+' source retired');
function bounds(o){let b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],o.raw[i+j]);b[j+3]=Math.max(b[j+3],o.raw[i+j]);}return b;}
for(const p of report.primary){const o=a.meshes.find(o=>o.id==='HOPE-PHOTO-'+p.room+'-HIGH-VERTICAL-LEAD'),b=bounds(o);assert(b[3]-b[0]<.012&&b[5]-b[2]<.012,'primary wire is vertical, not an invented wall run');assert(b[4]-b[1]>.28&&b[4]-b[1]<.31);assert(b[0]>15.18&&b[3]<21.67);}
const [b2,b3]=report.classroomFittings;
assert.equal(b2.room,'B2');assert.equal(b3.room,'B3');
assert.equal(b2.meshes.length,4);assert.equal(b3.meshes.length,1);
const find=id=>a.meshes.find(o=>o.id===id);
for(const id of [...b2.meshes,...b3.meshes]){const o=find(id);assert(o&&a.canRender(o)&&!o.photoOnly);assert(o.raw.every(Number.isFinite));}
for(const id of b2.meshes.slice(0,2)){
 const b=bounds(find(id));
 assert(b[2]>b2.nearWindowEdge&&b[5]<b2.doorJamb,'switch is entirely on the solid pier');
 assert(b[0]>=15.18&&b[3]<15.23&&b[1]>1.10&&b[4]<1.22,'switch stays flush to the room-side plaster');
}
const [nearest]=context.hopePhotoRoofDetails.rooms.find(r=>r.block==='B'&&r.index===2).trusses.slice(-1);
assert.equal(b2.high.startZ,nearest.bottom.a[2]);
assert(b2.high.endZ<b2.doorJamb&&b2.high.endZ-b2.high.startZ>1&&b2.high.level>3.3,'the high run starts at roof steel and remains clear of the doorway');
const p3=bounds(find(b3.meshes[0]));
assert(p3[0]>19.85&&p3[3]<21.10&&p3[1]>2.7&&p3[4]-p3[1]>.88&&p3[4]-p3[1]<.95,'tan lead hangs wholly inside the room, over head height');
assert(b3.path.at(-1)[1]>b3.path.at(-3)[1],'loose cable curves back upward at the free tip');
assert.equal(JSON.stringify(context.hopeDoorControls.getState()),doors,'room fittings do not alter door operation');
const bx=bounds(a.meshes.find(o=>o.id==='HOPE-PHOTO-B-TEACHER-ABOVE-DOOR-LEAD'));assert(bx[0]>18.8105&&bx[3]<18.85);assert(bx[1]>2.61,'above-door lead avoids the actual doorway and ventilation holes');assert(bx[2]>8.5&&bx[5]<9.5);
const ar=bounds(a.meshes.find(o=>o.id==='HOPE-PHOTO-A-TEACHER-SWITCH-RISER'));assert(ar[0]>56.1057&&ar[3]<56.15,'A wire is on room side, not out on porch');assert(ar[2]>35.04&&ar[5]<35.565,'A switch lies in solid pier between door/window');
for(const id of ['V57-A-OFFICE-WALL-LAMP','V60-B-TEACHER-WALL-LAMP'])assert(a.meshes.some(o=>o.id===id&&!o.hidden),'wall-lamp control geometry retained '+id);
assert(a.meshes.filter(o=>/^EX-[AB]-V49-.*-CABLE$/.test(o.id)&&!o.hidden).length===12,'all existing classroom pendant leads retained');
for(const before of raw){assert.equal(before.o.raw,before.raw,'source arrays retained');assert.equal(JSON.stringify(before.o.col),before.col,'source finishes retained');if(!report.retired.includes(before.o.id))assert.equal(before.o.hidden,before.hidden,'unrelated visibility retained');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'saved cameras retained');
const n=a.meshes.length;context.HopePhotoRoomCables.init(context.hopePhotoCorrectionScene);assert.equal(a.meshes.length,n,'initialization is idempotent');
console.log(JSON.stringify({pass:true,retiredGenericOrMisplaced:report.retired.length,roomSpecificParts:report.meshes.length,primaryRooms:3,doorwayFittings:b2.meshes.length+b3.meshes.length,teacherDoorLead:true,sourceBuffersPreserved:true,savedViewsPreserved:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
