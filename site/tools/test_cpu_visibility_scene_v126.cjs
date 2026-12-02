'use strict';
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
harness=harness.slice(0,harness.indexOf("const assert=require('node:assert/strict')"));
harness=harness.replace('i===4?scripts[i]',"scripts[i].includes('function drawCpu()')?scripts[i]").replace('timeout:30000','timeout:120000');
harness=harness.replace('window.__audit={drawCpu,','window.__audit={matrix:()=>vp,dimensions:()=>[screenW,screenH],settleCamera:()=>{if(dest){cam={...dest,t:[...dest.t]};dest=null;}},drawCpu,');
new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),clock=require('node:perf_hooks').performance,a=context.__audit;
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-cpu-visibility-v126.js'),'utf8'),context);
const filter=context.HopeCpuVisibility;
context.HopeCpuDepth={render:()=>({}),line(){}};ctx2d.getImageData=()=>({data:new Uint8ClampedArray(870*652*4)});ctx2d.putImageData=()=>{};
ids.get('view').clientWidth=870;ids.get('view').clientHeight=652;
const fingerprint=faces=>{const h=crypto.createHash('sha256');for(const f of faces)h.update(JSON.stringify([...f.slice(0,7),f[7].id,...f.slice(8)]));return h.digest('hex');};
const sourceHash=()=>{const h=crypto.createHash('sha256');for(const o of a.meshes){h.update(o.id);h.update(Buffer.from(o.raw.buffer,o.raw.byteOffset,o.raw.byteLength));}return h.digest('hex');};
const original=sourceHash(),results=[];
function check(key){
 context.HopeCpuVisibility=undefined;let start=clock.now();a.drawCpu();const beforeMs=clock.now()-start,before=context.__cpuFacesAudit,beforeHash=fingerprint(before);
 const visible=a.meshes.filter(a.canRender),frame=filter.frame(a.matrix(),...a.dimensions()),retained=visible.filter(o=>frame.intersects(o));
 const triangles=visible.reduce((n,o)=>n+o.raw.length/18,0),kept=retained.reduce((n,o)=>n+o.raw.length/18,0);
 context.HopeCpuVisibility=filter;start=clock.now();a.drawCpu();const afterMs=clock.now()-start,after=context.__cpuFacesAudit;
 assert.equal(after.length,before.length,key+': exact visible triangle count');assert.equal(fingerprint(after),beforeHash,key+': identical projected faces, normals, world centers, sort order and depths');
 results.push({key,meshes:visible.length,culledMeshes:visible.length-retained.length,triangles,skippedTriangles:triangles-kept,skippedPercent:Math.round((triangles-kept)/triangles*100),beforeMs:Math.round(beforeMs),afterMs:Math.round(afterMs),visibleFaces:after.length});
 console.log(JSON.stringify(results.at(-1)));
}
for(const key of ['overview','extension']){a.goView(key);a.settleCamera();check(key);}
for(const key of ['oct26_a_baby','oct26_a_middle','oct26_b_p1','oct26_b_p2','oct26_a_corner','oct26_kitchen']){a.openCompare(key);check(key);a.closeCompare();}
assert(results.some(r=>r.skippedPercent>40),'close views omit substantial off-camera geometry');assert.equal(sourceHash(),original,'geometry buffers unchanged');
// Culling remains local to the camera pass: drawCpu invokes solar casters first,
// with all visible meshes, including meshes subsequently rejected by the camera.
const source=a.drawCpu.toString();assert(source.indexOf('hopeCpuSunShadows(visible)')<source.indexOf('cpuFrustum.intersects(o)'));
console.log('PASS eight actual campus/classroom views: exact face/depth identity, original geometry, off-camera solar casters and reduced projection workload.');
`)(require,__dirname,process);
