const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const script=html.match(/<script id="rainwater-model">([\s\S]*?)<\/script>/)?.[1];
assert(script,'rain model found');
const meshes=[],tube=(points,r)=>points.flatMap(p=>[...p,0,1,0]);
const context={window:{},Float32Array,Math,Number,Map,Error};
vm.createContext(context);vm.runInContext(script,context);
const model=context.window.HopeRainModel;
model.init({pushRuntimeMesh:(id,cat,color,alpha,raw)=>{const o={id,cat,color,alpha,raw};meshes.push(o);return o},v17TubeRaw:tube,meshes:[],wake(){}});
const paths=[
 {id:'RT01-COLLECTOR',points:[[1,3,1],[4,3,1],[4,2,1]],radius:.063},
 {id:'RT02-COLLECTOR',points:[[8,3,2],[10,3,2]],radius:.063},
 {id:'OCCLUDED',points:[[1,3,1]],radius:.063}
];
assert.equal(model.addPhysicalFlows(paths),4,'only visible spans receive moving markers');
assert.equal(model.getAnimationState().physicalFlowCount,4);
const physical=meshes.filter(o=>o.hopeRain?.physical);
assert.equal(physical.length,4);
assert(physical.every(o=>o.hopeRain.kind==='flow'&&o.hopeRain.variant==='both'));
model.setVisible(true);model.setAnimating(true);model.tick(900);
const a=physical.map(o=>Array.from(o.raw));
assert(physical.every(o=>!o.hidden),'existing pipe flow appears while rain plays');
model.tick(1600);
assert(physical.some((o,i)=>JSON.stringify(Array.from(o.raw))!==JSON.stringify(a[i])),'flow moves along existing visible pipe');
model.setVariant('B');
assert(physical.every(o=>!o.hidden),'existing pipe effects remain in either proposed variant');
model.setAnimating(false);
assert(physical.every(o=>o.hidden),'pause hides moving markers');
model.setAnimating(true);model.setVisible(false);
assert(physical.every(o=>o.hidden),'closing the rain overlay clears effects');
console.log('PASS: existing visible pipe water moves and follows pause, variant and visibility.');
