'use strict';
// Executes the actual proposal generator. DOM/GPU are mocked: these are
// placement and roof-fit checks, not a rendered-image or fire-safety assessment.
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
context.hopeCampusNavigation.project('hope');
const audit=context.__audit;assert(audit?.meshes,'Core proposal geometry is captured');
const meshes=audit.meshes.filter(m=>audit.canRender(m));
const near=(a,b,t=3e-5,label='number')=>assert(Math.abs(a-b)<=t,`${label}: ${a} != ${b}`);
function bounds(m){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<m.raw.length;i+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],m.raw[i+j]);hi[j]=Math.max(hi[j],m.raw[i+j]);}
 return {lo,hi};
}
const bodies=meshes.filter(m=>/^V33-PLAN-B-R37-CANDIDATE-EXTINGUISHER-12KG(?:-\d+)?$/.test(m.id));
assert.equal(bodies.length,3,'Three visible extinguishers: one existing and two additions');
const frontZ=10.209568;
const data=context.hopeR28Proposal.getData();
const doors=data.doors.filter(d=>d.face==='courtyard').sort((a,b)=>a.room-b.room);
assert.equal(doors.length,3,'Three courtyard doors are retained');
const ordered=bodies.map(m=>({m,b:bounds(m)})).sort((a,b)=>a.b.lo[0]-b.b.lo[0]);
for(let i=0;i<ordered.length;i++){
 const {m,b}=ordered[i],x=(b.lo[0]+b.hi[0])/2,z=(b.lo[2]+b.hi[2])/2;

 near(z,frontZ+.22,3e-5,`Extinguisher ${i+1} front centre`);
 near(b.lo[1],.45,3e-5,'Body mounting base');near(b.hi[1],1.02,3e-5,'Body mounting top');
 // Model +X is left when looking at this courtyard facade in the supplied photo.
 assert(b.lo[0]>doors[i].opening[1]+.035,`Extinguisher ${i+1} stays left of its door without narrowing it`);
 assert(b.lo[2]>frontZ,`Extinguisher ${i+1} stays on the exterior face`);
 const nextWindow=data.windows.filter(w=>w.room===doors[i].room&&w.face==='courtyard'&&w.x[0]>doors[i].opening[1]).sort((a,b)=>a.x[0]-b.x[0])[0];
 assert(nextWindow,`Door ${i+1} has the expected neighbouring window`);
 near(x,(doors[i].opening[1]+nextWindow.x[0])/2,3e-5,`Extinguisher ${i+1} centred on current masonry gap`);
 assert(b.hi[0]<nextWindow.x[0]-.035,`Extinguisher ${i+1} leaves the window opening clear`);
 assert.equal(m.v33PlanVariant,'B','Extinguisher belongs to the proposal stage');
}
const caps=meshes.filter(m=>m.id.startsWith('V33-PLAN-B-R37-PIER-UPPER-'));
assert.equal(caps.length,4,'All four matching green facade strips reach the roof');
const stripX=[26,26+20.95/3,26+2*20.95/3,46.83];
const roofHeight=z=>3.35+(z-1.459568)/8.75-.003;
const capOrder=caps.map(m=>({m,b:bounds(m)})).sort((a,b)=>a.b.lo[0]-b.b.lo[0]);
for(let i=0;i<capOrder.length;i++){
 const {m,b}=capOrder[i];
 near(b.lo[0],stripX[i],4e-5,'Green strip axis');near(b.hi[0]-b.lo[0],.12,4e-5,'Existing green strip width');
 near(b.lo[1],3.35,4e-5,'Upper strip joins the original lower strip');
 near(b.lo[2],10.009568,4e-5,'Upper strip inner face');near(b.hi[2],10.219568,4e-5,'Upper strip outer face');
 near(b.hi[1],roofHeight(b.hi[2]),4e-5,'Upper strip reaches the high roof line');
 for(let j=0;j<m.raw.length;j+=6){const y=m.raw[j+1],z=m.raw[j+2];assert(y<=roofHeight(z)+4e-5,'No green strip vertex protrudes through the roof');if(y>3.351)near(y,roofHeight(z),4e-5,'Strip top follows the sloped roof');}
 assert.equal(m.v8Material,2,'Green finish uses the existing plaster/concrete material');
}
console.log('PASS: three photo-left extinguishers, clear door/window openings, four roof-fitted green facade strips.');
