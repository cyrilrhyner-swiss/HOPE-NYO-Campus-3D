// Physical passage, slab continuity, ground-seated support and route checks.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('i===4?scripts[i]',"scripts[i].includes('function drawCpu()')?scripts[i]");
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit,api=context.hopePhotoCorrectionScene;
for(const f of ['hope-photo-building-details.js','hope-photo-teacher-repair.js','hope-photo-a-veranda-repair.js','hope-photo-storage-bands.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context);
const hash=o=>crypto.createHash('sha256').update(Buffer.from(o.raw.buffer,o.raw.byteOffset,o.raw.byteLength)).digest('hex'),sources=a.meshes.map(o=>({o,raw:o.raw,hash:hash(o),hidden:o.hidden,color:JSON.stringify(o.col)})),saved=JSON.stringify(a.v15Store.exportObject().views);
const routes=()=>JSON.stringify([context.hopeV52RT02Collector,context.hopePhotoAVerandaRepair.drainage]);
const rainBefore=routes();
a.state.existing=true;a.state.proposed=false;a.state.furniture=false;a.state.trees=false;a.nav.eye=[50,1.72,7.8];
const route=[];for(const x of [50.3,51.2,52.7,54.2,56,58.5])for(const z of [7.15,7.85,8.45])route.push([x,z]);
const blockedBefore=route.map(([x,z])=>a.walkBlocked(x,z));assert(blockedBefore.every(v=>!v),'source passage route already clear');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-passage-ground.js'),'utf8'),context);
const r=context.hopePhotoPassageGround;assert(r?.initialized);assert.equal(r.created.length,8);assert.equal(r.surfaces.length,3);assert.equal(r.retired.length,3);
const mesh=id=>a.meshes.find(o=>o.id===id),bounds=o=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],o.raw[i+j]);hi[j]=Math.max(hi[j],o.raw[i+j]);}return {lo,hi};};
const near=(a,b,msg)=>assert(Math.abs(a-b)<1e-5,msg+': '+a+' vs '+b);
near(r.passage.retainedWidth,r.sourcePassage.width,'inherited passage width retained');near(r.passage.newZ[1]-r.passage.newZ[0],2.1,'2.10 m width retained');
assert(r.passage.newZ[0]>=r.passage.clearGap[0]-1e-6&&r.passage.newZ[1]<=r.passage.clearGap[1],'passage seated between actual walls');
const plan=mesh('site-P_SLAB-V30-RETAINED'),retained=mesh('site-P_SLAB-HOPE-PHOTO-RETAINED');assert(plan.hidden);assert(plan.raw.length-retained.raw.length>=36,'the separately clipped passage is replaced');
const kept=[];for(let i=0;i+17<plan.raw.length;i+=18){const t=Array.from(plan.raw.slice(i,i+18));if(![0,6,12].every(j=>t[j]>=52.53&&t[j]<=58.94&&t[j+2]>=6.39&&t[j+2]<=8.51))kept.push(...t);}assert.deepEqual(Array.from(retained.raw),kept,'all other plan triangles exact');
// Independent vertical ray/triangle sampling confirms the surface is at the
// retained walking Y, including the newly connected courtyard apron.
function topAt(o,x,z){let top=-Infinity;for(let i=0;i+17<o.raw.length;i+=18){const [p,q,s]=[0,6,12].map(j=>Array.from(o.raw.slice(i+j,i+j+3))),d=(q[2]-s[2])*(p[0]-s[0])+(s[0]-q[0])*(p[2]-s[2]);if(Math.abs(d)<1e-10)continue;const u=((q[2]-s[2])*(x-s[0])+(s[0]-q[0])*(z-s[2]))/d,v=((s[2]-p[2])*(x-s[0])+(p[0]-s[0])*(z-s[2]))/d;if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)top=Math.max(top,u*p[1]+v*q[1]+(1-u-v)*s[1]);}return top;}
const slab=mesh('HOPE-PHOTO-PASSAGE-RAISED-SLAB');let heightProbes=0;
for(const x of [50.3,51.2,52.7,54.2,56,58.5])for(const z of [7.15,7.85,8.15]){near(topAt(slab,x,z),r.sourcePassage.top,'passage walking surface exact');heightProbes++;}
for(const s of r.surfaces){const b=bounds(mesh(s.id));near(b.hi[1],s.top,'surface top');assert(s.bottom>r.unchanged.terrainTop&&s.bottom-r.unchanged.terrainTop<.003,'concrete rests at retained soil');assert(s.top<=r.unchanged.verandaTop,'no proud kerb added');for(const v of mesh(s.id).raw)assert(Number.isFinite(v));}
const faceMesh=mesh(r.edgeMesh),faceBounds=bounds(faceMesh);
assert(faceMesh.raw.every((v,i)=>i%6!==4||Math.abs(v)<.0001),'Exposed concrete edges retain their vertical normals');
assert(faceMesh.col[0]<slab.col[0]&&faceMesh.col[2]<slab.col[2],'Exposed sides are darker than the slab top');
near(faceBounds.lo[1],r.unchanged.terrainTop+.002,'Concrete edges meet the soil');
const endTread=r.surfaces.find(s=>s.id==='HOPE-PHOTO-A-VERANDA-END-TREAD');
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-a-veranda-landing.js'),'utf8'),context);
const sideTread=bounds(mesh('EX-A-PHOTO-BABY-VERANDA-LOWER-LANDING'));
near(sideTread.hi[1],endTread.top,'both sides of the Baby Class tread meet at one level');
near(sideTread.lo[1],endTread.bottom,'side tread also reaches the ground');
// The former uniformly spaced row floated above the court. Every new group
// has buried roots and leaves that stop outside the landings and passage.
const plants=[0,1,2].map(i=>mesh('EX-A-PHOTO-BABY-VERANDA-HEDGE-'+i));
const planting=context.hopePhotoAVerandaLanding.plantCenters;
const soil=mesh('site-P_CAMPUS'), rootPoints=[];
const clearSurfaces=[slab,mesh(endTread.id),mesh('EX-A-PHOTO-BABY-VERANDA-LOWER-LANDING'),mesh('EX-A-V25-VERANDA-ACCESS-APRONS')];
assert(plants.every(o=>o?.v9Planting&&o.v8Material===5&&!o.photoOnly));
const originalBed=bounds(mesh('site-P_GRASS'));
const leafTop=bounds(plants[2]).hi[1];
assert(bounds(plants[2]).lo[1]<originalBed.hi[1]+.015&&leafTop>originalBed.hi[1]+.20,'variegated foliage extends from turf to crowns');
assert(plants.reduce((total,o)=>total+o.n/3,0)<3000,'small batched shrubs stay within the geometry budget');
for(const o of plants){
 assert(o.raw.every(Number.isFinite),'finite plant geometry');
 for(let i=0;i<o.raw.length;i+=6){
  const [x,y,z]=o.raw.subarray(i,i+3);
  assert(clearSurfaces.every(surface=>!Number.isFinite(topAt(surface,x,z))),'plants outside concrete');
  assert(x>originalBed.hi[0]||z<originalBed.lo[2],'new groups clear of original facade strip and planting');
  if(o===plants[0]&&y<=r.unchanged.terrainTop)rootPoints.push([x,z]);
 }
}
for(const [x,z] of planting){
 assert(Number.isFinite(topAt(soil,x,z))&&rootPoints.some(([px,pz])=>Math.hypot(px-x,pz-z)<.14),'each shrub has roots at campus ground level');
}
assert(plants.every((o,i)=>i===0||o.col[0]>plants[i-1].col[0]),'brighter centres and pale leaf margins');
const oldQuality=context.hopeRenderStats?.quality||'balanced';
for(const quality of ['low','high']){
 context.hopeRenderQuality(quality);
 assert(plants.every(o=>a.canRender(o)),'normal model displays plants in '+quality);
 for(const photo of ['oct26_storage_wide','oct26_passage','oct26_a_corner','p_0518_0063']){
  a.openCompare(photo);
  assert(plants.every(o=>a.canRender(o)),photo+' shows planting in '+quality);
  a.closeCompare();
 }
}
context.hopeRenderQuality(oldQuality);
near(r.unchanged.verandaTop-sideTread.hi[1],.1,'upper riser remains visible');
assert.deepEqual(route.map(([x,z])=>a.walkBlocked(x,z)),blockedBefore,'18 real door/passage approach routes stay clear');
const p=r.supportPad,oldPost=mesh('V49-RT02-PASSAGE-PIPE-SUPPORT'),newPost=mesh('HOPE-PHOTO-RT02-GROUND-SEATED-PIPE-SUPPORT'),oldB=bounds(oldPost),newB=bounds(newPost),pad=bounds(mesh('HOPE-PHOTO-RT02-ROUNDED-SUPPORT-PAD'));
near(topAt(mesh('site-P_CAMPUS'),p.axis[0],p.axis[1]),p.ground,'support ground sampled from actual terrain');near(pad.lo[1],p.ground+.001,'pad seated 1mm above soil');near(pad.hi[1],p.top,'pad top');assert(p.postBottom<p.top&&p.postBottom>p.ground,'post overlaps pad');
for(const j of [0,2]){near(oldB.lo[j],newB.lo[j],'post section retained');near(oldB.hi[j],newB.hi[j],'post section retained');}near(oldB.hi[1],newB.hi[1],'pipe support top exact');near(newB.lo[1],p.postBottom,'only lower end extended');
assert.deepEqual(Array.from(newPost.raw).filter((_,i)=>i%6!==1),Array.from(oldPost.raw).filter((_,i)=>i%6!==1),'support axis and normals exact');
const tie=r.supportTie,wire=mesh(tie.id),wireBounds=bounds(wire),centre=context.hopeV52RT02Collector.support;
assert.deepEqual(Array.from(tie.sources),['oct26_passage','oct26_storage_tank']);
for(let i=0;i<3;i++)near(tie.centre[i],centre[i],'wire is centred at the existing pipe support');
assert(wire.v17Rainwater&&wire.v17Tank==='RT02','wire follows RT02 visibility');
assert(wire.raw.every(Number.isFinite));
assert(wireBounds.lo[1]<newB.hi[1]&&wireBounds.hi[1]>centre[1]+.30,'wire reaches from within the post top to above the pipe');
assert(tie.ends.every(p=>p[1]>centre[1]+tie.wrapRadius)&&tie.ends[0][1]<tie.ends[1][1],'the two ends project above the pipe at uneven heights');
assert.equal(routes(),rainBefore,'existing rain collector paths remain exact');
for(const key of r.sources){a.openCompare(key);for(const id of r.created)assert(a.canRender(mesh(id)),'ground correction renders in photo '+key);a.closeCompare();}
for(const s of sources){assert.equal(s.o.raw,s.raw);assert.equal(hash(s.o),s.hash,'original source vertices retained');assert.equal(JSON.stringify(s.o.col),s.color);if(!r.retired.includes(s.o.id))assert.equal(s.o.hidden,s.hidden,'unrelated visibility retained');}
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'saved views retained');
const count=a.meshes.length;assert.equal(context.HopePhotoPassageGround.init(api),r);assert.equal(a.meshes.length,count,'idempotent');
// Install the production finishes after the tank collar, just as the viewer does.
context.atob=value=>Buffer.from(value,'base64').toString('binary');
for(const file of ['hope-photo-tank-plinths.js','hope-ground-finishes.js'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const court=mesh('site-P_CAMPUS'),earth=mesh('HOPE-PHOTO-RT02-COURT-EARTH');
assert(earth?.hopeGroundFinish,'RT02 uses the original photo ground sample');
const earthBounds=bounds(earth),[ex,ey,ez]=earthBounds.lo,[tx,ty,tz]=earthBounds.hi;
for(let x=ex;x<=tx;x+=.5)for(let z=ez;z<=tz;z+=.5)near(topAt(court,x,z)+.0025,ey,'Finish follows the continuous court soil');
near(ey,ty,'Baked layer has a constant height');
assert.equal(earth.raw.length,36,'Two triangles carry the local finish');
const {texture,cpuSurface}=context.HopeGroundFinishes,uploads=[];
const gl={createTexture:()=>({}),bindTexture(){},texParameteri(){},generateMipmap(){},texImage2D(...args){uploads.push(args);}};
texture(gl,court.hopeGroundFinish);texture(gl,earth.hopeGroundFinish);
assert.deepEqual(uploads.map(upload=>upload.slice(3,5)),[[256,256],[512,512]],'Only one local detail texture is allocated');
const finish=earth.hopeGroundFinish,face=[];face[7]=earth;face[9]=1;
const cpu=cpuSurface(face,{inverseVP:Array(16).fill(1)},1024,768);
assert.deepEqual([cpu.tw,cpu.th,cpu.periodU,cpu.periodV],[512,512,16,16]);
const [,local]=uploads.map(v=>v[8]);
assert(local.every((byte,i)=>Math.abs(cpu.data[i]-byte/(255*finish.mean[i%3]))<1e-6),'WebGL and Canvas use the same colour sample');
assert.deepEqual(route.map(([x,z])=>a.walkBlocked(x,z)),blockedBefore,'Visual finish keeps the photographed passage clear');
assert.equal(routes(),rainBefore,'Visual finish keeps the RT02 water routes');
const tile=earth.hopeGroundFinish.pixels,pixel=(x,z)=>{
 const n=512,k=3*(((Math.floor(z*32)&511)*n)+(Math.floor(x*32)&511));
 return (tile[k]+tile[k+1]+tile[k+2])/3;
};
const samples=(x,z,r)=>Array.from({length:32},(_,i)=>{const a=i*Math.PI/16;return pixel(x+r*Math.cos(a),z+r*Math.sin(a));});
const mean=values=>values.reduce((sum,value)=>sum+value,0)/values.length;
const [tankX,,tankZ]=api.entities.rt02.pos;
const radius=context.hopePhotoTankPlinths.rt02Base.radius;
assert(mean(samples(tankX,tankZ,radius+.12))<mean(samples(tankX,tankZ,radius+.73))-5,'The photographed soil is darker at the plinth toe');
a.openCompare('oct26_storage_tank');
assert(a.canRender(earth),'RT02 finish renders in its original comparison');
a.closeCompare();
const bed=mesh('HOPE-PHOTO-A-VERANDA-BED-MARGIN'),turf=mesh('site-P_GRASS');
assert(bed?.hopeGroundFinish,'There is turf between the source lawn and the nursery landing');
const stones=api.meshes.filter(o=>o.id.startsWith('HOPE-PHOTO-A-BED-LOOSE-STONES-'));
assert.equal(stones.length,3,'All loose stones share three material batches');
for(const stone of stones){
 assert(!stone.photoOnly,'The stones remain in the ordinary campus scene');
 for(let i=0;i<stone.raw.length;i+=6){
  const [x,y,z,nx,ny,nz]=stone.raw.subarray(i,i+6);
  const soilY=Math.max(topAt(turf,x,z),topAt(bed,x,z));
  assert(y>=soilY-.025&&y<soilY+.10,'Each visible stone sits in the lawn');
  near(Math.hypot(nx,ny,nz),1,'Stone face has a valid normal');
  assert(!Number.isFinite(topAt(slab,x,z))&&!Number.isFinite(topAt(mesh('EX-A-PHOTO-BABY-VERANDA-LOWER-LANDING'),x,z)),'Stone edging keeps both concrete approaches clear');
 }
}
const pocketFinish=bed.hopeGroundFinish;
texture(gl,pocketFinish);
const sampleColor=(x,z)=>{
 const w=pocketFinish.width,scale=w/pocketFinish.repeat;
 const k=3*((Math.floor(z*scale)&(w-1))*w+(Math.floor(x*scale)&(w-1)));
 return pocketFinish.pixels.slice(k,k+3);
};
const greenMinusRed=radius=>mean(Array.from({length:36},(_,i)=>{
 const angle=i*Math.PI/18;
 const [red,green]=sampleColor(48.23+radius*Math.cos(angle),10.13+radius*Math.sin(angle));
 return green-red;
}));
assert(greenMinusRed(.77)>greenMinusRed(.25)+12,'The area inside the stones reads as bare earth against the surrounding grass');
a.openCompare('oct26_storage_wide');
assert([bed,...stones].every(o=>a.canRender(o)),'The bed and loose stones appear together in the original wide comparison');
a.closeCompare();
console.log(JSON.stringify({pass:true,walkingHeightProbes:heightProbes,routeProbes:route.length,retainedVerandaWidth:r.unchanged.verandaWidth,retainedPassageWidth:r.passage.retainedWidth,continuousBabyClassTread:true,groundSeatedPad:true,upperPipeSupportExact:true,photoMatchedWireTie:true,rainRoutesUnchanged:true,sourcesAndSavedCamerasRetained:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
