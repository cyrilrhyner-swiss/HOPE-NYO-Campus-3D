// Exercise the source-supported finish split in the real initialized scene.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('timeout:30000','timeout:90000').replace('window.__audit={meshes','window.__audit={surfaceAlpha:hopeSurfaceAlpha,meshes');
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ['hope-photo-building-details.js','hope-photo-exterior-bands.js','hope-photo-teacher-repair.js','hope-photo-a-veranda-repair.js','hope-photo-storage-bands.js','hope-photo-passage-ground.js','hope-photo-roof-details.js','hope-photo-kitchen-repair.js','hope-photo-primary-cabinets.js','hope-photo-room-cables.js','hope-photo-garden-lettuce.js','hope-photo-landscape.js','hope-photo-garden-context.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-teacher-furniture.js','hope-photo-middle-class.js','hope-photo-primary3-reveal.js','hope-photo-door-evidence.js'])load(file);
a.openCompare('wa27_0009');
const hash=o=>crypto.createHash('sha256').update(Buffer.from(o.raw.buffer,o.raw.byteOffset,o.raw.byteLength)).digest('hex');
const before=a.meshes.map(o=>({o,raw:o.raw,hash:hash(o),col:plain(o.col),hidden:o.hidden}));
const cameraRecords=()=>{const data=a.v15Store.exportObject();delete data.exportedAt;return JSON.stringify(data);};
const camera=cameraRecords(),doors=JSON.stringify(context.hopeDoorControls.getState()),inventory=JSON.stringify(context.hopeR28Interiors.getInventory());
load('hope-photo-teacher-b-reveal.js');
const report=context.hopePhotoTeacherBReveal;assert(report&&report.records.length===3);assert.equal(report.made.length,6);
const find=id=>a.meshes.find(o=>o.id===id),bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[i+k]);b[k+3]=Math.max(b[k+3],o.raw[i+k]);}return b;};
const near=(x,y)=>assert(Math.abs(x-y)<2e-6,x+' near '+y);
const reveal=find('EX-B-V11-TEACHERROOM-WALL');
for(const r of report.records){
 const source=find(r.source),inner=find(r.inner),outer=find(r.outer),ib=bounds(inner),ob=bounds(outer),b=r.bounds;
 assert(source.hidden);assert(!inner.hidden&&!outer.hidden);
 for(let k=0;k<6;k++)near(k<3?Math.min(ib[k],ob[k]):Math.max(ib[k],ob[k]),b[k]);
 near(ob[3],ib[0]);near(ob[3]-ob[0],.030);near(ob[0],b[0]);near(ib[3],b[3]);
 for(const o of [inner,outer]){assert.equal(o.cat,source.cat);assert.equal(o.photoOnly,!!source.photoOnly);assert.equal(o.roof,!!source.roof);assert.equal(o.alpha,source.alpha);for(const n of o.raw)assert(Number.isFinite(n));}
 assert.deepEqual(plain(inner.col),plain(reveal.col),'inside finish follows the existing green structural reveal');
 assert.deepEqual(plain(outer.col),plain(source.col),'exterior blue finish stays exact');
}
for(const prior of before){assert.equal(prior.o.raw,prior.raw);assert.equal(hash(prior.o),prior.hash,'original vertices remain exact: '+prior.o.id);assert.deepEqual(plain(prior.o.col),prior.col,'original finish record remains exact');if(!report.retired.includes(prior.o.id))assert.equal(prior.o.hidden,prior.hidden,'unrelated visibility retained');}
assert.equal(cameraRecords(),camera);assert.equal(JSON.stringify(context.hopeDoorControls.getState()),doors);assert.equal(JSON.stringify(context.hopeR28Interiors.getInventory()),inventory);
const meshCount=a.meshes.length;assert.equal(context.HopePhotoTeacherBReveal.init(context.hopePhotoCorrectionScene),report);load('hope-photo-teacher-b-reveal.js');assert.equal(context.HopePhotoTeacherBReveal.init(context.hopePhotoCorrectionScene),report);assert.equal(a.meshes.length,meshCount,'repeat init/load adds no duplicate geometry');
for(const open of [false,true]){context.hopeDoorControls.setStates({'teacher-B':open});for(const id of report.made)assert(a.canRender(find(id)),'fixed casing/reveal follows existing building independently of the movable leaf');}
const priorExisting=a.state.existing;a.state.existing=false;for(const id of report.made)assert(!a.canRender(find(id)),'existing-building layer hides both finishes');a.state.existing=priorExisting;
// The reported large blue fields are interior jamb/head rays, not door leaves.
// With the finish split they hit green while the physical opening stays exact.
const pose={eye:[18.35,1.85,8.65],yaw:-110.13518631831596*Math.PI/180,el:.21593154542414147*Math.PI/180,fovDeg:117.34476656425325,rollDeg:1.3976921308452326};
const sub=(x,y)=>x.map((v,i)=>v-y[i]),dot=(x,y)=>x.reduce((s,v,i)=>s+v*y[i],0),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
function rayHit(tri,dir){const e1=sub(tri[1],tri[0]),e2=sub(tri[2],tri[0]),h=cross(dir,e2),det=dot(e1,h);if(Math.abs(det)<1e-10)return Infinity;const q0=sub(pose.eye,tri[0]),u=dot(q0,h)/det;if(u<0||u>1)return Infinity;const q=cross(q0,e1),v=dot(dir,q)/det;if(v<0||u+v>1)return Infinity;const t=dot(e2,q)/det;return t>1e-6?t:Infinity;}
function nearest(u,v){const sy=Math.sin(pose.yaw),cy=Math.cos(pose.yaw),se=Math.sin(pose.el),ce=Math.cos(pose.el),angle=pose.rollDeg*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle),right=[cy,0,-sy],up=[-sy*se,ce,-cy*se],forward=[-sy*ce,-se,-cy*ce],tan=Math.tan(pose.fovDeg*Math.PI/360),x=-(u-.5)*2*tan*.75,y=(.5-v)*2*tan,dir=forward.map((n,j)=>n+(right[j]*c-up[j]*sn)*x+(up[j]*c+right[j]*sn)*y);let best=Infinity,id=null;
 for(const o of a.meshes){if(!a.canRender(o)||!o.raw||a.surfaceAlpha(o,true)<.999)continue;for(let i=0;i+17<o.raw.length;i+=18){const t=rayHit([0,6,12].map(j=>[o.raw[i+j],o.raw[i+j+1],o.raw[i+j+2]]),dir);if(t<best){best=t;id=o.id;}}}return id;
}
const probeResults=[];for(const p of [[.20,.20],[.35,.20],[.55,.20],[.10,.40],[.14,.55],[.5,.35],[.48,.58]])probeResults.push({pixel:p,id:nearest(...p)});
for(const p of [[.20,.20],[.35,.20]])assert.equal(nearest(...p),'HOPE-PHOTO-B-TEACHER-MINT-REVEAL-HEAD','photographed inner lintel is green: '+p);
for(const p of [[.10,.40],[.14,.55]])assert.equal(nearest(...p),'HOPE-PHOTO-B-TEACHER-MINT-REVEAL-HIGH','photographed inner jamb is green: '+p);
assert.equal(nearest(.5,.35),'EX-B-ROOF-SOFFIT','near-threshold roof sightline clears the fixed head');
assert.equal(nearest(.55,.20),'HOPE-PHOTO-B-TEACHER-ROOF-STEEL','photographed exposed roof member remains visible');
assert.equal(nearest(.48,.58),'HOPE-PHOTO-B-TEACHER-FRIDGE-DOORS','fridge remains visible in its photographed region');
console.log(JSON.stringify({probeResults}));
console.log('PASS: Teacher B reveal finish follows source photo; combined envelope/opening, all source geometry/cameras/inventory and independent door state are preserved.');
`;
new Function('require','__dirname',harness+checks)(require,__dirname);
