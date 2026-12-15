'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8')
 .split("const assert=require('node:assert/strict')")[0];
const model=new Function('require','__dirname','process',harness+'\nreturn context;')(require,__dirname,process);
const index=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const scene=model.hopePhotoCorrectionScene;
const before=JSON.stringify(model.hopeViewBridge.capture());
for(const name of ['building-details','teacher-repair','a-veranda-repair','storage-bands','passage-ground','tank-plinths']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets','hope-photo-'+name+'.js'),'utf8'),model);
}
const walls=scene.meshes.filter(o=>o.hopeStorageEave);
const slabs=scene.meshes.filter(o=>o.hopePassageEave);
assert.equal(walls.length,7);
assert.equal(slabs.length,1);
const slab=slabs[0],end=walls.find(o=>o.id==='R28-STORAGE-WALL-L');
assert.equal(slab.id,'HOPE-PHOTO-PASSAGE-RAISED-SLAB');
const close=(v,w)=>assert(Math.abs(v-w)<.00001, v+' expected near '+w);
const [x,y,z,slope]=end.hopeStorageEave;
const [start,stop,edge,high]=slab.hopePassageEave;
close(x,52.183709);close(z,1.35);close(y,2.75);
close(start,x);close(stop,59.743709);close(edge,7.19);close(high,3.01);
close(y+slope*(edge-z),high);
const output={};
const scope={window:model,gl:{uniform4f:(k,...v)=>output[k]=v,uniform1f:(k,v)=>output[k]=v},
 uStorageEave:'eave',uStorageMasonry:'finish',renderQuality:'high',
 state:{existing:true,roof:true,cad:false,xray:false},section:{enabled:false},
 v9TexturesEnabled:true,hopeSunRenderState:()=>null,v24LightingMode:'default'};
const binder=index.slice(index.indexOf('function bindStorageShade(o){'),index.indexOf('function v9PhotoMaterial(o){'));
const bind=vm.runInNewContext(binder+'\nbindStorageShade',scope);
function check(o,value,eave){
 delete output.finish;
 bind(o);
 assert.equal(output.finish,value,o.id);
 if(eave)assert.deepEqual(output.eave,Array.from(eave));
}
for(const quality of ['low','high']){
 scope.renderQuality=quality;
 const fast=quality==='low';
 for(const o of walls)check(o,o.v8Material===17?(fast?1:-2):-1,end.hopeStorageEave);
 check(slab,-3,slab.hopePassageEave);
 check(scene.meshes.find(o=>o.id==='R28-STORAGE-FLOOR'),0);
 for(const [obj,key,value] of [[scope.state,'existing',false],[scope.state,'roof',false],
  [scope.state,'cad',true],[scope.state,'xray',true],[scope.section,'enabled',true],
  [scope,'hopeSunRenderState',()=>({})],[scope,'v9TexturesEnabled',false],
  [scope,'v24LightingMode','night'],[model,'hopeRainWeatherActive',true]]){
  const original=obj[key];
  check(slab,-3,slab.hopePassageEave);
  obj[key]=value;
  check(slab,0);
  check(end,fast?1:0,fast?[0,0,0,0]:null);
  check(walls.find(o=>o.v8Material===2),0);
  obj[key]=original;
 }
}
for(const [suffix,rgb] of [['',[252,247,223]],['-COUPLING',[136,128,112]],['-ELBOW',[170,161,141]]]){
 const part=scene.meshes.find(o=>o.id==='HOPE-PHOTO-RT02-DRAW-OFF'+suffix);
 assert.deepEqual(Array.from(part.col,x=>Math.round(255*x)),rgb);
}
assert.equal(JSON.stringify(model.hopeViewBridge.capture()),before);
console.log('Storage eaves, passage, Fast brickwork, bypass modes and RT02 outlet passed.');
