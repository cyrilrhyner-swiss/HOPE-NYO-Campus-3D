'use strict';
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_sun_render_v62.cjs'),'utf8').split('const a=context.__audit,assert=')[0];
harness=harness.replace('shadowState,v8UpdateShadows};','shadowState,v8UpdateShadows,hopeCpuSunShadows,hopeSunShadowCasters};');
new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict'),a=context.__audit;
let sun={enabled:true,altitude:28,azimuth:100,northOffset:68,azimuthSign:-1,shadows:true};context.hopeSunSimulation={get:()=>sun};
const visible=a.meshes.filter(a.canRender),before=visible.map(o=>o.raw);context.hopeRenderQuality('low');
const first=a.hopeCpuSunShadows(visible);assert(first&&first.triangles>1000&&first.fragments>1000,'actual school geometry populates software shadows');assert.equal(first.size,384,'low-power memory remains bounded');
const probes=[];for(let x=24;x<=50;x+=.5)for(let z=12;z<=37;z+=.5)if(first.sample(x,.1,z)<.9)probes.push([x,z]);assert(probes.length>20,'shadows reach the real assembly courtyard');
assert(context.hopeSunRender.get().shadowsAvailable&&context.hopeSunRender.get().shadowsActive);assert.equal(a.hopeCpuSunShadows(visible),first,'unchanged direction/geometry reuses the map');
sun={...sun,azimuth:260};const afternoon=a.hopeCpuSunShadows(visible);assert.notEqual(afternoon,first);assert(probes.some(([x,z])=>afternoon.sample(x,.1,z)!==first.sample(x,.1,z)),'afternoon changes ground shadow locations');
sun.shadows=false;assert.equal(a.hopeCpuSunShadows(visible),null);assert.equal(context.hopeSunRender.get().shadowsActive,false);
sun.shadows=true;sun.altitude=-1;assert.equal(a.hopeCpuSunShadows(visible),null,'below-horizon sun casts no shadow');sun.enabled=false;assert.equal(a.hopeCpuSunShadows(visible),null,'disabled simulation leaves normal rendering intact');
visible.forEach((o,i)=>assert.equal(o.raw,before[i],'shadow calculation never changes model vertices'));
// Exercise the real GPU pass with a minimal driver stub: explicit solar shadows
// get a small map even when automatic quality has chosen Low power.
const source=a.v8UpdateShadows.toString(),ss={key:'',size:512,program:{},fbo:{},matrix:null};let allocated=0;
const env={window:{},gl:new Proxy({},{get:()=>()=>{}}),hopeSunRenderState:()=>({enabled:true,altitude:28,azimuth:100,northOffset:68,shadows:true}),renderPresets:{low:{shadow:0}},renderQuality:'low',renderStats:{shadowPasses:0},shadowState:ss,v8ShadowTarget:n=>{allocated=n;return true},v24LightMatrix:()=>[],section:{enabled:false},aPhotoCoord:0,aNorm:1,materialFor:()=>0,v8WhiteTexture:()=>({})};
vm.createContext(env);vm.runInContext(source,env);assert(env.v8UpdateShadows([]));assert.equal(allocated,512);assert.equal(env.renderStats.shadowPasses,1);
console.log(JSON.stringify({pass:true,visibleCasters:a.hopeSunShadowCasters(visible).length,triangles:first.triangles,fragments:first.fragments,courtyardShadowProbes:probes.length,lowPowerGpuMap:allocated,geographyPreserved:true,disabledRestores:true}));
`)(require,__dirname,process);
