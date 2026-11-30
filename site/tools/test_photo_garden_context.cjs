// Actual source scene: planted detail stays in retained garden footprints and
// no architectural, path, tree-inventory or camera source geometry is moved.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit,api=context.hopePhotoCorrectionScene;
for(const f of ['hope-photo-garden-lettuce.js','hope-photo-landscape.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+f),'utf8'),context);
const digest=o=>crypto.createHash('sha256').update(Buffer.from(o.raw.buffer,o.raw.byteOffset,o.raw.byteLength)).digest('hex');
const sources=a.meshes.map(o=>({o,raw:o.raw,hash:digest(o),hidden:o.hidden,col:JSON.stringify(o.col)})),saved=JSON.stringify(a.v15Store.exportObject().views),trees=JSON.stringify(context.hopeR28Vegetation.getReport()),lettuce=JSON.stringify(context.hopeGardenLettuce.centres);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-garden-context.js'),'utf8'),context);
const r=context.hopePhotoGardenContext;assert(r);assert.equal(r.lettuce.heads,96);assert.equal(r.lettuce.centres.length,96);assert(r.plants.length>200&&r.plants.length<500);assert(r.selectedMarkerIndices.length>=8&&r.selectedMarkerIndices.length<30);
assert.equal(JSON.stringify(context.hopeGardenLettuce.centres),lettuce,'all original lettuce centres retained');
const inside=(x,z,p)=>{let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;};
const sourceField=a.meshes.find(o=>o.id==='site-P_GARDEN'),paths=a.meshes.filter(o=>!o.hidden&&/^site-P_(PATH|SLAB)/.test(o.id));
function inMesh(x,z,m){for(let i=0;i<m.raw.length;i+=18){const t=[0,6,12].map(j=>[m.raw[i+j],m.raw[i+j+2]]),[a,b,c]=t,d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<1e-9)continue;const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(z-c[1]))/d,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(z-c[1]))/d;if(Math.min(u,v,1-u-v)>-1e-6)return true;}return false;}
let fieldChecks=0,headChecks=0,triangles=0;
for(const id of r.created){const o=a.meshes.find(o=>o.id===id);assert(o&&!o.hidden);assert(!o.roof&&!o.photoOnly);assert(o.raw.every(Number.isFinite));assert(o.raw.length%18===0);triangles+=o.n/3;
 if(id.startsWith('HOPE-PHOTO-T01-')){const b=r.lettuce.originalFootprint;for(let i=0;i<o.raw.length;i+=6){assert(o.raw[i]>=b[0]&&o.raw[i]<=b[3]&&o.raw[i+2]>=b[2]&&o.raw[i+2]<=b[5]);assert(o.raw[i+1]<.30,'lettuce stays low');headChecks++;}}
 else if(!id.includes('RETAINED-'))for(let i=0;i<o.raw.length;i+=6){const x=o.raw[i],z=o.raw[i+2];assert(inside(x,z,r.fieldPolygon),'new garden detail remains within bounded near field');assert(inMesh(x,z,sourceField),'new detail has source garden ground below it');assert(!paths.some(m=>inMesh(x,z,m)),'existing paths/slabs clear');assert(o.raw[i+1]<.9,'no new tall tree forms');fieldChecks++;}
}
for(const o of sources){assert.equal(o.o.raw,o.raw);assert.equal(digest(o.o),o.hash,'original vertices retained');assert.equal(JSON.stringify(o.o.col),o.col,'original material retained');assert.equal(o.o.hidden,r.retired.includes(o.o.id)?true:o.hidden,'only selected garden batches retire');}
const bedCopy=a.meshes.find(o=>o.id==='HOPE-PHOTO-GARDEN-RETAINED-BED-MARKERS'),shootCopy=a.meshes.find(o=>o.id==='HOPE-PHOTO-GARDEN-RETAINED-CROP-MARKERS');
for(const [original,copy]of [['garden-beds',bedCopy],['garden-shoots',shootCopy]]){const raw=[],src=a.meshes.find(o=>o.id===original);for(let i=0;i<77;i++)if(!r.selectedMarkerIndices.includes(i))raw.push(...src.raw.slice(i*540,(i+1)*540));assert.deepEqual(Array.from(copy.raw),raw,'distant crop markers retained exactly');}
for(const key of ['wa27_0025','wa27_0027']){a.openCompare(key);for(const id of r.created)assert(a.canRender(a.meshes.find(o=>o.id===id)),id+' visible in '+key);a.closeCompare();}
context.hopeTreeVisibility.set({all:false});for(const id of r.created.filter(id=>id.includes('LOW-FOLIAGE')))assert(!a.canRender(a.meshes.find(o=>o.id===id)),'garden-side shrub foliage follows tree visibility');
assert.equal(JSON.stringify(context.hopeR28Vegetation.getReport()),trees,'tree inventory and centres untouched');assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'camera source store unchanged');
const total=a.meshes.length;assert.equal(context.HopePhotoGardenContext.init(api),r);assert.equal(a.meshes.length,total,'idempotent');

const find=id=>a.meshes.find(o=>o.id===id);
const load=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',name),'utf8'),context);
load('hope-photo-garden-path.js');
const nearPath=find('HOPE-PHOTO-GARDEN-PATH-NEAR-CURVE'),nearRaw=nearPath.raw;
const terrainRaw=sourceField.raw;
load('hope-photo-final-landscape.js');
const gardenRoute=context.hopePhotoFinalLandscape,shoulder=gardenRoute.shoulders;
assert(shoulder&&shoulder.meshIds.length===3,'the garden route has graded shoulders and low plants');
assert.equal(shoulder.ground,terrainRaw[1]);
assert.equal(sourceField.raw,terrainRaw,'retained garden terrain stays in place');
assert.equal(nearPath.raw,nearRaw,'near path is outside the new grading');
const track=find('HOPE-PHOTO-GARDEN-PATH-BROAD-BEND');
assert.equal(track.raw.length/18,2*(gardenRoute.pathSections.length-1),'walking ribbon has the original sections');
for(let i=1;i<track.raw.length;i+=6)assert(Math.abs(track.raw[i]-gardenRoute.level)<1e-6,'walking height is unchanged');
const edgeSections=shoulder.sections;
const firstZ=edgeSections[0][0],lastZ=edgeSections.at(-1)[0];
assert(lastZ>69,'the shoulders extend beyond the broad bend towards the T02 lawn');
const join=gardenRoute.courtyardJoin,joinSurface=find(join.mesh);
assert(join.start<join.entry&&join.base<gardenRoute.level&&joinSurface.raw.length===6*18);
for(let i=0;i<joinSurface.raw.length;i+=6){
 const [x,y,z,,ny]=joinSurface.raw.subarray(i,i+6);
 assert(z>=join.start-1e-5&&z<=join.entry+1e-5&&ny>.2,'courtyard join is a genuine walkable surface');
 assert(y>=join.base-1e-5&&y<=gardenRoute.level+1e-5,'court join stays within the existing ground levels');
 if(y>join.base+.01)assert(nearPath.raw.some((v,j)=>j%6===0&&Math.abs(v-x)<1e-5&&Math.abs(nearPath.raw[j+2]-z)<1e-5),'raised vertices share the beginning of the near path');
}
let sharedEdge=0,lowerEdge=0;
for(const id of shoulder.meshIds){
 const surface=find(id);
 assert(surface&&!surface.hidden&&surface.raw.every(Number.isFinite));
 for(let i=0;i<surface.raw.length;i+=6){
  const [x,y,z]=surface.raw.subarray(i,i+3);
  assert(z>=firstZ-1e-5&&z<=lastZ+1e-5&&inMesh(x,z,sourceField),'shoulder stays within the existing garden terrain');
  const endpoint=edgeSections.findIndex(p=>p[0]>=z-1e-5);
  const [f,a,b]=edgeSections[Math.max(0,endpoint-1)];
  const [g,c,d]=edgeSections[Math.max(1,endpoint)];
  const t=(z-f)/(g-f),pathLeft=a+(c-a)*t,pathRight=b+(d-b)*t;
  assert(x<=pathLeft+1e-5||x>=pathRight-1e-5,'the walking ribbon stays clear');
  assert(Math.min(Math.abs(x-pathLeft),Math.abs(x-pathRight))<.55,'edge work remains next to the existing path');
  const canopyAllowance=id.endsWith('LOW-LEAVES')?.075:0;
  assert(y>=shoulder.ground&&y<=gardenRoute.level+canopyAllowance+1e-5,'no raised curb or tall vegetation added');
  if(Math.abs(y-gardenRoute.level)<1e-6) sharedEdge++;
  if(Math.abs(y-shoulder.ground-.003)<1e-6) lowerEdge++;
 }
}
assert(sharedEdge>100&&lowerEdge>100,'shoulders meet both the existing walking surface and the orchard floor');
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'photo camera records stay unmodified');
console.log(JSON.stringify({pass:true,lettuceHeads:96,mixedCropClumps:r.plants.length,grassClumps:r.grassCentres.length,lowFoliageClumps:r.shrubs.length,replacedNearFieldMarkers:r.selectedMarkerIndices.length,retainedDistantMarkers:77-r.selectedMarkerIndices.length,fieldChecks,headChecks,triangles,sharedEdge,lowerEdge,originalsAndTreeInventoryAndCamerasRetained:true}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
