// Actual source geometry: teacher framing differs by room, and the A inner
// finish must reach the existing roof without touching the aperture wall.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,api=context.hopePhotoCorrectionScene;
const saved=JSON.stringify(a.v15Store.exportObject().views),originals=a.meshes.map(o=>({o,raw:o.raw,values:Array.from(o.raw||[]),col:Array.from(o.col||[]),hidden:o.hidden}));
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-building-details.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-teacher-repair.js'),'utf8'),context);
const report=context.hopePhotoTeacherRepair;assert(report&&report.made.length>=10);
assert.equal(report.steel.filter(s=>s.block==='A'&&s.kind==='interior longitudinal member').length,3);
assert.equal(report.steel.filter(s=>s.block==='B'&&s.kind==='interior crossmember').length,1);
for(const s of report.steel){assert.equal(s.width,.052);assert.equal(s.depth,.062);const roof=report.roofProfiles[s.block],at=x=>roof.y0+(roof.y1-roof.y0)*(x-roof.x0)/(roof.x1-roof.x0);for(const p of [s.a,s.b])assert(Math.abs(p[1]-(at(p[0])-.044))<1e-7,'member follows the existing roof slope');}
for(const s of report.steel.filter(s=>s.kind==='interior longitudinal member')){assert.equal(s.a[0],s.b[0]);assert(s.b[2]-s.a[2]>3);}
for(const id of ['EX-A-V48-TEACHER-ROOF-STEEL','EX-B-V48-TEACHER-ROOF-STEEL','EX-A-V18-OFFICE-INNER-WALL-PAINT'])assert(a.meshes.find(o=>o.id===id).hidden,'obsolete schematic surface hidden');
for(const block of ['A','B'])for(let i=0;i<3;i++){const old=a.meshes.find(o=>o.id==='EX-'+block+'-V11-TEACHERROOM-PORCH-PURLIN-'+i),next=a.meshes.find(o=>o.id==='HOPE-PHOTO-'+block+'-TEACHER-PORCH-STEEL-'+i);assert(old.hidden);assert.deepEqual(Array.from(next.raw),Array.from(old.raw),'porch member positions exact');assert.equal(next.v8Material,9);assert(next.roof&&!next.photoOnly);}
const walls=a.meshes.find(o=>o.id==='HOPE-PHOTO-A-TEACHER-ROOF-FOLLOWING-INNER-WALLS');assert.equal(walls.raw.length,108);assert.equal(walls.v8Material,2);assert(!walls.roof&&!walls.photoOnly);
const roof=report.roofProfiles.A,at=x=>roof.y0+(roof.y1-roof.y0)*(x-roof.x0)/(roof.x1-roof.x0);
const member=report.eaveMember;
assert(member&&member.sources.length===3);
const bar=a.meshes.find(o=>o.id===member.id),pier=a.meshes.find(o=>o.id===member.pier);
const axis=(o,k)=>o.raw.filter((_,i)=>i%6===k);
const aDivider=a.meshes.find(o=>o.id==='EX-A-UPPER-PARTITION-INFILL');
const bDivider=a.meshes.find(o=>o.id==='EX-B-V65-UPPER-PARTITION-INFILL');
const aMembers=a.meshes.find(o=>o.id==='HOPE-PHOTO-A-TEACHER-ROOF-STEEL');
const bMembers=a.meshes.find(o=>o.id==='HOPE-PHOTO-B-TEACHER-ROOF-STEEL');
for(let i=0;i<3;i++){
 const part={raw:aMembers.raw.slice(i*216,(i+1)*216)};
 assert(Math.abs(Math.max(...axis(aDivider,2))-Math.min(...axis(part,2))-.006)<.00001,'Block A teacher-room steel enters the shared divider');
}
assert(Math.abs(Math.max(...axis({raw:bMembers.raw.slice(0,216)},2))-Math.min(...axis(bDivider,2))-.006)<.00001,'Block B teacher-room crossmember enters the shared divider');
const xs=axis(bar,0),ys=axis(bar,1),zs=axis(bar,2),pierZ=axis(pier,2);
const gaps=Array.from(xs,(x,i)=>at(x)-ys[i]);
assert(bar.roof&&!bar.photoOnly&&bar.v14Building==='A');
assert(Math.min(...xs)>roof.x0&&Math.min(...xs)<roof.x0+.012,'steel starts directly below the front eave');
assert(Math.abs(Math.max(...xs)-Math.min(...axis(pier,0)))<.012,'steel terminates at the garden pier head');
assert(Math.min(...zs)>Math.min(...pierZ)&&Math.max(...zs)<Math.max(...pierZ),'steel is centred over the pier');
assert(Math.abs(Math.min(...gaps)-.002)<.0001&&Math.max(...gaps)<.045,'steel follows the retained sheet profile');
const roofA=a.state.roofA;
a.state.roofA=true;assert(a.canRender(bar));
a.state.roofA=false;assert(!a.canRender(bar));
a.state.roofA=roofA;
let roofChecks=0;for(const f of report.paint){for(const p of f.points.slice(2)){assert(Math.abs(p[1]-(at(p[0])-.004))<1e-7,'wall top follows actual soffit');roofChecks++;}for(let i=0;i<41;i++){const t=i/40,a=f.points[3],b=f.points[2],p=a.map((x,j)=>x*(1-t)+b[j]*t);assert(Math.abs(p[1]-(at(p[0])-.004))<1e-7,'complete wall top has no open strip');roofChecks++;}}
// The rebuilt finish contains only rear/end/divider planes: no panel is
// added in the X-facing door/window wall.
for(let i=0;i<walls.raw.length;i+=18){const xs=[walls.raw[i],walls.raw[i+6],walls.raw[i+12]];assert(!xs.every(x=>Math.abs(x-56.105709)<.005));}
for(const s of originals){assert.equal(s.o.raw,s.raw);assert.deepEqual(Array.from(s.o.raw||[]),s.values,'original vertices retained');assert.deepEqual(Array.from(s.o.col||[]),s.col,'original colours retained');if(/TEACHERROOM-WALL$|WALL-WINDOW-BATCH|DOOR-JAMB|DOOR-HEAD/.test(s.o.id))assert.equal(s.o.hidden,s.hidden,'real apertures remain intact');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved);
const count=a.meshes.length;context.HopePhotoTeacherRepair.init(api);assert.equal(a.meshes.length,count,'init is idempotent');
console.log(JSON.stringify({pass:true,threeAInteriorMembers:true,oneBInteriorMember:true,roofChecks,exactPorchMembers:6,wallAperturesPreserved:true,sourceAndCamerasRetained:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
