// Exercise the actual entrance datum, quality switch and canopy installer together.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const repo=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(__dirname,'test_a1_cpu_wall_depth.cjs'),'utf8');
const prefix=source.split("const assert=require('node:assert/strict')")[0];
const model=new Function('require','__dirname','process',prefix+'\nreturn context;')(require,__dirname,process);
const scene=model.hopePhotoCorrectionScene,gate=model.hopeBoundaryGeometry.get().entrance;
const load=name=>vm.runInContext(fs.readFileSync(path.join(repo,'dist/assets',name),'utf8'),model);
load('hope-cpu-depth-v124.js');
load('hope-photo-entrance-woodland.js');
const fringe=model.hopePhotoEntranceWoodland;
const wood=scene.meshes.find(m=>m.id===fringe.meshIds[0]);
const leaves=scene.meshes.filter(m=>m.hopeEntranceLeafProxy);
assert.equal(leaves.length,5);
assert(leaves.every(model.__audit.canRender));
const count=scene.meshes.length;
load('hope-photo-entrance-woodland.js');
assert.equal(scene.meshes.length,count);
const originalCreate=model.document.createElement;
let decoding=false;
model.Image=class{set src(_){decoding=true;this.onload?.();decoding=false;}};
model.document.createElement=t=>t==='canvas'&&decoding?{getContext:()=>({drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})})}:originalCreate(t);
load('hope-photo-campus-canopies.js');
const queue=[];
model.setTimeout=fn=>{queue.push(fn);return queue.length;};
model.hopeRenderQuality('high');
while(queue.length)queue.shift()();
const crown=scene.meshes.find(m=>m.id==='HOPE-CANOPY-'+fringe.crown.id);
assert(model.HopeCampusCanopies.entranceFringeReady);
assert(model.__audit.canRender(crown));
assert(leaves.every(m=>!model.__audit.canRender(m)));
assert(model.__audit.canRender(wood));
const along=gate.b.map((v,i)=>(v-gate.a[i])/gate.clearWidth);
for(const m of [wood,...leaves,crown]){
 for(let i=0;i<m.raw.length;i+=6){
  const dx=m.raw[i]-gate.center[0],dz=m.raw[i+2]-gate.center[1];
  assert(along[0]*dx+along[1]*dz < -gate.clearWidth/2,'clear opening');
  assert(model.hopeGroundFit.inside(m.raw[i],m.raw[i+2]),'all woodland faces stay on campus side of the actual fence');
 }
}
model.hopeRenderQuality('low');
assert(!model.__audit.canRender(crown));
assert(leaves.every(model.__audit.canRender));
assert(model.__audit.canRender(wood));
const fast=[wood,...leaves].reduce((s,o)=>s+o.n/3,0);
assert(fast<4000&&crown.n/3<1900);
console.log(JSON.stringify({entranceWidth:gate.clearWidth,fastTriangles:fast,leafCardTriangles:crown.n/3,qualityRoundTrip:true}));
