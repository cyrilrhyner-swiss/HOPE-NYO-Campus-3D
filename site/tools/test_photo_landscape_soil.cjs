// Exercise the actual model and verify the courtyard soil lighting repair.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('i===4?',"scripts[i].includes('function drawCpu()')?");
harness=harness.replace('depthPlane:hopeCpuA1DepthPlane,','depthPlane:hopeCpuA1DepthPlane,cpuColor,');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
const original=a.meshes.find(o=>o.id==='V21-COURTYARD-STAND-BARE-SOIL');
const campus=a.meshes.find(o=>o.id==='site-P_CAMPUS');
assert(original&&campus&&!original.hidden,'original bare soil and campus present');
const raw=Array.from(original.raw),saved=JSON.stringify(a.v15Store.exportObject().views),originalColor=[...original.col];
assert(raw.length>=54&&raw.length%18===0,'valid retained soil triangles after perimeter clipping');for(let i=0;i<raw.length;i+=6)assert(raw[i+4]<-.999,'previous patch had downward normals');
const x=raw[0],y=raw[1],z=raw[2];
const before=a.cpuColor(original,0,-1,0,x,y,z);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-photo-landscape.js'),'utf8'),context,{timeout:30000});
const fixed=a.meshes.find(o=>o.id==='HOPE-PHOTO-COURTYARD-BARE-SOIL-UP');
assert(fixed&&original.hidden&&a.canRender(fixed),'only exact corrected soil copy renders');
assert.equal(fixed.cat,original.cat);assert.equal(fixed.v8Material,original.v8Material);assert.deepEqual([...fixed.col],originalColor);
assert.equal(fixed.raw.length,raw.length);assert.deepEqual(Array.from(original.raw),raw,'original bytes unchanged');
for(let i=0;i<raw.length;i+=6){assert.deepEqual(Array.from(fixed.raw.slice(i,i+3)),raw.slice(i,i+3),'position and depth exact');assert.deepEqual(Array.from(fixed.raw.slice(i+3,i+6)),[0,1,0],'upward ground normals');}
const after=a.cpuColor(fixed,0,1,0,x,y,z),adjacent=a.cpuColor(campus,0,1,0,x,y,z);
assert.equal(before,after,'two-sided CPU lighting matches the GPU even for reversed imported normals');assert.equal(after,adjacent,'earth matches neighboring campus shading');
assert.equal(JSON.stringify(a.v15Store.exportObject().views),saved,'saved views unchanged');
assert(context.hopePhotoLandscapeEvidence.soilNormalsCorrected);
const evidence=context.hopePhotoLandscapeEvidence;
assert(evidence.centres.some(p=>p.source==='site-P_FOREST'),'woodland ground cover is present on the real source mask');
const triangles=o=>{const out=[];for(let i=0;i+17<o.raw.length;i+=18)out.push([0,6,12].map(j=>[o.raw[i+j],o.raw[i+j+1],o.raw[i+j+2]]));return out;};
const surfaces=evidence.surfaceIds.flatMap(id=>triangles(a.meshes.find(o=>o.id===id))),blocked=a.meshes.filter(o=>['site-P_PATH','site-P_SLAB'].includes(o.id)).flatMap(triangles);
const contains=(x,z,t)=>{const side=(p,q)=>(q[0]-p[0])*(z-p[2])-(q[2]-p[2])*(x-p[0]),v=[side(t[0],t[1]),side(t[1],t[2]),side(t[2],t[0])];return v.every(n=>n>=-1e-5)||v.every(n=>n<=1e-5);};
let checked=0;for(const o of a.meshes.filter(o=>/^HOPE-PHOTO-LOW-GROUND-COVER-/.test(o.id)))for(let i=0;i<o.raw.length;i+=6){const x=o.raw[i],y=o.raw[i+1],z=o.raw[i+2],source=surfaces.find(t=>contains(x,z,t));assert(source,'ground cover vertex lies within a source surface');assert(y>=source[0][1]&&y<=source[0][1]+.21,'ground cover is low');assert(!blocked.some(t=>contains(x,z,t)),'ground cover avoids paths and building pads');assert(!(x>=25.9&&x<=47.05&&z>=1.35&&z<=10.32),'ground cover avoids proposal footprint');checked++;}
assert(checked>100,'real model has visible bounded ground cover');
console.log(JSON.stringify({pass:true,unchangedPositions:raw.length/6,upwardNormals:true,matchingCampusLighting:true,savedViewsUnchanged:true,groundCoverVertices:checked,woodlandPatches:evidence.centres.filter(p=>p.source==='site-P_FOREST').length}));
`;
new Function('require','__dirname','process',harness+checks)(require,__dirname,process);
