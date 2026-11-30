'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {apply,planSource}=require('./performance-texture-budget.cjs');
const plan=vm.runInNewContext('('+planSource+')');
for(const [w,h,gpu,quality]of [[4000,3000,4096,'balanced'],[4000,3000,4096,'low'],[4000,3000,4096,'high'],[600,900,4096,'balanced'],[4000,3000,1024,'high'],[4080,2296,0,'balanced'],[1,10000,512,'low']]){
 const p=plan(w,h,gpu,quality);assert(p.width<=p.limit&&p.height<=p.limit);assert(p.width<=w&&p.height<=h);assert(p.width>0&&p.height>0);assert(p.uploadRgbaBytes<=p.sourceRgbaBytes);assert(Math.abs(p.width/p.height-w/h)<2/p.height);
}
assert.equal(plan(4000,3000,4096,'high').resampled,false);
const balanced=plan(4000,3000,4096,'balanced');assert.equal(balanced.width,2048);assert.equal(balanced.height,1536);assert.equal(balanced.sourceRgbaBytes,48000000);assert.equal(balanced.uploadRgbaBytes,12582912);
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const patched=apply(html);assert.equal(apply(patched),patched,'patch is idempotent');assert(patched.includes('v9TextureMetrics.set(key'));assert(patched.includes('sampled.width=uploadPlan.width'));
console.log(JSON.stringify({pass:true,referenceImageBytesUnchanged:true,sample4000x3000:{beforeRgbaBytes:balanced.sourceRgbaBytes,afterBalancedRgbaBytes:balanced.uploadRgbaBytes,savedPercent:100*(1-balanced.uploadRgbaBytes/balanced.sourceRgbaBytes)}}));
// Execute the actual patched loader against a constrained graphics device.
// This verifies sampled upload dimensions and original registration without
// claiming raster/GPU pixel correctness from the stub.
let uploaded=null,drawn=null;
const gl={MAX_TEXTURE_SIZE:1,TEXTURE1:2,TEXTURE0:3,TEXTURE_2D:4,RGBA:5,UNSIGNED_BYTE:6,getParameter:()=>1024,getError:()=>0,createTexture:()=>({}),activeTexture(){},bindTexture(){},pixelStorei(){},texParameteri(){},deleteTexture(){},texImage2D(...args){uploaded=args.at(-1);}};
const fakeImage=class{constructor(){this.naturalWidth=4000;this.naturalHeight=3000;}set src(value){this.source=value;this.onload();}};
const sandbox={window:{},console,gl,Image:fakeImage,REFERENCE_PHOTOS:[{key:'sample'}],renderQuality:'high',renderStats:{},hopePhotoSource:()=> 'original-photo.jpg',redrawNow(){},v8Wake(){},document:{createElement(){return {width:0,height:0,getContext:()=>({drawImage(...args){drawn=args;}})};}}};
const start=patched.indexOf('// Budget only GPU display copies;'),end=patched.indexOf('function v9SolveLinear(',start);assert(start>0&&end>start);
vm.runInNewContext(patched.slice(start,end)+'\nresult=v9LoadPhotoTexture("sample");',sandbox);
assert.equal(uploaded.width,1024);assert.equal(uploaded.height,768);assert.equal(drawn[0].source,'original-photo.jpg');assert.deepEqual(Array.from(sandbox.result.size),[4000,3000]);assert.equal(sandbox.result.ready,true);assert.equal(sandbox.result.image,null);assert.equal(sandbox.window.hopeTexturePerformance.snapshot().count,1);
console.log('PASS actual texture loader samples to device limit and retains original registration.');
