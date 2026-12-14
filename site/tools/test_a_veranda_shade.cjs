// Exercise the actual uniforms with the corrected canopy and both types of open vent.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8')
 .split("const assert=require('node:assert/strict')")[0];
const model=new Function('require','__dirname','process',harness+'\nreturn context;')(require,__dirname,process);
const index=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const scene=model.hopePhotoCorrectionScene;
const before=JSON.stringify(model.hopeViewBridge.capture());
for(const file of ['hope-photo-exterior-bands.js','hope-photo-a-veranda-repair.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets',file),'utf8'),model);
}
const uniforms=[];
const scope={window:model,gl:{uniform3f:(k,...v)=>uniforms.push(v)},uAVeranda:1,
 state:{existing:true,roof:true,roofA:true,roofB:true,cad:false,xray:false},section:{enabled:false},
 v9TexturesEnabled:true,hopeSunRenderState:()=>null,v24LightingMode:'default'};
const binder=index.slice(index.indexOf('function bindAVeranda(){'),index.indexOf('function draw(){',index.indexOf('function bindAVeranda(){')));
const run=()=>{vm.runInNewContext(binder+'\nbindAVeranda();',scope);return uniforms.pop()};
const [x,y,depth]=run(),p=model.hopePhotoAVerandaRepair.canopy.soffit;
assert(Math.abs(x-52.533709)<.00001&&depth>2&&depth<3&&Math.abs(x-depth-p.x0)<1e-6);
assert(y>3.10&&y<3.16&&Math.abs((y-p.y0)/depth-(p.y1-p.y0)/(p.x1-p.x0))<1e-6);
for(const [obj,key,value] of [[scope.state,'existing',false],[scope.state,'roof',false],[scope.state,'roofA',false],
 [scope.state,'cad',true],[scope.state,'xray',true],[scope.section,'enabled',true],[scope,'v9TexturesEnabled',false],
 [scope,'v24LightingMode','courtyard'],[scope,'hopeSunRenderState',()=>({enabled:true})],
 [model,'hopeRainWeatherActive',true],[model,'hopePhotoAVerandaRepair',null]]){
 const original=obj[key];obj[key]=value;
 assert.deepEqual(run(),[0,0,0],key+' must switch the correction off');obj[key]=original;
}
scope.state.roofB=false;
assert.deepEqual(run(),[x,y,depth]);
const tag=index.match(/if\(o\.v18NurseryDetail&&o\.v8Material===2&&[^\n]+\n[^\n]+\n \}/);
assert(tag);
const select=new Function('o','gl','uMaterial',tag[0]);
const tagged=scene.meshes.filter(o=>{
 let value;
 select(o,{uniform1f:(k,v)=>{value=v}},'material');
 return value===2.125;
});
assert.equal(tagged.length,8);
for(const o of tagged){
 assert.match(o.id,/^EX-A-(?:V18-NURSERY-VENT-FRONT-|OPEN-COURTYARD-VENT-)/);
 assert(!o.hidden);
 for(let i=0;i<o.raw.length;i+=6){
  assert(o.raw[i]>x-.06&&o.raw[i]<x+.22&&o.raw[i+1]<y&&o.raw[i+2]>8.99&&o.raw[i+2]<33.845);
 }
}
assert.equal(JSON.stringify(model.hopeViewBridge.capture()),before);
assert(index.includes('uPhotoUse<.5&&uMeasuredMode==0.0&&')&&index.includes('smoothstep(0.,.30,uAVeranda.x-uEye.x)'));
const shade=index.indexOf('*enclosure*covered*(1.-opening)');
assert(shade>0&&shade<index.indexOf('vec3 lampLight='));
console.log('Block A roof plane, 11 bypasses, eight courtyard vents and unchanged camera passed.',{x,y,depth});
