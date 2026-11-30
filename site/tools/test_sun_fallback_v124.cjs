'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const env={};vm.createContext(env);for(const f of ['hope-sun-shadow-fallback-v124.js','hope-cpu-depth-v124.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',f),'utf8'),env);
const M=env.HopeSunShadowFallback;
// A roof plane at z=-.5 occludes z=.5 with identity light projection.
const roof={id:'test-roof',raw:new Float32Array([-.4,-.4,-.5,0,0,-1, .4,-.4,-.5,0,0,-1, .4,.4,-.5,0,0,-1, -.4,-.4,-.5,0,0,-1, .4,.4,-.5,0,0,-1, -.4,.4,-.5,0,0,-1])};
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const map=M.build({meshes:[roof],matrix:I,size:128,key:'test'});assert(map.triangles===2&&map.fragments>1000);assert(map.sample(0,0,.5)<.7,'geometry casts a visible shadow behind the roof');assert.equal(map.sample(.8,0,.5),1,'outside silhouette receives sunlight');assert.equal(map.sample(0,0,-.8),1,'closer objects are not darkened');assert.equal(M.build({meshes:[roof],matrix:I,size:128,key:'test'}),map,'static geometry reuses the map');
const shifted=I.slice();shifted[12]=.7;const changed=M.build({meshes:[roof],matrix:shifted,size:128,key:'test'});assert.notEqual(changed,map,'sun matrix invalidates cache');assert(changed.sample(0,0,.5)<.7,'world-space shadow follows transformed projection');roof.raw=roof.raw.slice();assert.notEqual(M.build({meshes:[roof],matrix:shifted,size:128,key:'test'}),changed,'opening/geometry change invalidates cache');
// Use a standard perspective view. Independent inverse projection of each pixel
// must agree with the fast composed screen/light sampler.
const flip=I.slice();flip[10]=-1;const projectionMap=M.build({meshes:[roof],matrix:flip,size:128,key:'projection'});
const near=.12,far=360,A=(far+near)/(far-near),B=-2*far*near/(far-near),inv=[1,0,0,0,0,1,0,0,0,0,0,1/B,0,0,-1,-A/B],sampler=projectionMap.screenSampler(inv,80,60,near,far);
for(const x of [10,30,40,50,70])for(const y of [10,30,50])for(const distance of [.3,.8,1.2]){
 const nx=2*(x+.5)/80-1,ny=1-2*(y+.5)/60,nz=A+B/distance,q=[nx,ny,nz,1],v=[0,0,0,0];for(let r=0;r<4;r++)for(let c=0;c<4;c++)v[r]+=inv[c*4+r]*q[c];const p=v.slice(0,3).map(n=>n/v[3]);
 assert(Math.abs(sampler(x+.5,y+.5,1/distance)-projectionMap.sample(...p))<1e-8,'per-pixel shadow projection matches independent world reconstruction');
}
// Actual depth-render output becomes darker with a shadow sampler and restores
// exactly when it is removed; the geometry depth and visible coverage stay fixed.
const w=12,h=12,base=new Uint8ClampedArray(w*h*4).fill(255);let result;
const ctx={getImageData:()=>({data:base.slice()}),putImageData:x=>{result=x.data}};
const face=[2,0,0,12,0,0,12,{id:'ground'},0,1,0,0,0,0,0,2,2,2];
const color=()=> 'rgb(200,180,160)',alpha=()=>1;
env.HopeCpuDepth.render(ctx,w,h,w,h,[face],alpha,color,{inverseVP:inv});const day=result.slice();
env.HopeCpuDepth.render(ctx,w,h,w,h,[face],alpha,color,{inverseVP:inv,shadow:{screenSampler:()=>()=>.64}});assert(result[0]<day[0]&&result[1]<day[1],'Canvas depth pass applies visible shadow');
env.HopeCpuDepth.render(ctx,w,h,w,h,[face],alpha,color,{inverseVP:inv});assert.deepEqual(result,day,'disabling sun restores exact pixels');
// The fixed school depth must remain bit-identical when only one caster moves.
const stationary=mesh=>mesh===roof, moving={raw:new Float32Array(roof.raw)};
const opts={meshes:[roof,moving],matrix:I,size:128,stationary};
M.clear();let fixedDraws=0;
const clipForMesh=mesh=>{if(mesh===roof)fixedDraws++;return null;};
M.build({...opts,key:'first',clipForMesh});
for(let i=2;i<moving.raw.length;i+=6)moving.raw[i]-=.2;
const updated=M.build({...opts,key:'next',clipForMesh});assert.equal(fixedDraws,1,'stationary caster rasterized once');
M.clear();const reference=M.build({...opts,key:'complete',stationary:null});
assert.deepEqual(Array.from(updated.depth),Array.from(reference.depth),'layered shadows equal complete geometry');
console.log(JSON.stringify({pass:true,shadowTriangles:map.triangles,shadowFragments:map.fragments,geometryProjection:true,cacheInvalidation:true,pixelDarkening:true,disableRestores:true}));
