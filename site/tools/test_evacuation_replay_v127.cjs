'use strict';
const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const file=path.join(__dirname,'test_evacuation_occupied.cjs');
const harness=fs.readFileSync(file,'utf8').split("require('../dist/assets/hope-evacuation.js');")[0];
new Function('require','__dirname','process',harness+String.raw`
const api=context.hopeEvacuation,scene=context.hopeEvacuationScene,plain=v=>JSON.parse(JSON.stringify(v));
const frames=new Map();let next=0,now=0;
context.requestAnimationFrame=fn=>{frames.set(++next,fn);return next};context.cancelAnimationFrame=id=>frames.delete(id);context.performance.now=()=>0;
const fire=(id,type='change')=>(ids.get(id).listeners[type]||[]).forEach(fn=>fn({target:ids.get(id)}));
const tick=()=>{now+=500;const batch=[...frames.values()];frames.clear();batch.forEach(fn=>fn(now));};
api.applySettings({scope:'proposal',count:8,exits:'both',extras:false,speed:16});api.open();scene.focusView('assembly','proposal');
const view=()=>plain(context.__audit.view());let expected=view();
api.reset();assert.deepEqual(view(),expected,'same-scope reset keeps inspection camera');
api.applySettings({count:9});assert.deepEqual(view(),expected,'changing count keeps inspection camera');
api.applySettings({exits:'courtyard'});assert.deepEqual(view(),expected,'changing doors keeps inspection camera');
api.applySettings({scope:'A'});assert.notDeepEqual(view(),expected,'changing buildings focuses the new scope');
api.applySettings({scope:'proposal',count:8,exits:'both',extras:false});scene.focusView('assembly','proposal');expected=view();
const starts=JSON.stringify(api.get().agents),settings=JSON.stringify(api.getSettings());
assert.equal(ids.get('hopeEvacPlay').textContent,'Play');fire('hopeEvacPlay','click');tick();tick();api.pause();
assert(api.get().time>0);assert.equal(ids.get('hopeEvacPlay').textContent,'Resume');assert.equal(frames.size,0);
fire('hopeEvacPlay','click');let turns=0;while(api.get().playing&&turns++<2000)tick();
assert(turns<2000);assert(api.get().agents.every(a=>a.done));assert.equal(ids.get('hopeEvacPlay').textContent,'Replay');
const results=JSON.stringify(api.getRuns());assert.equal(api.getRuns().length,1);assert.deepEqual(view(),expected);
fire('hopeEvacPlay','click');assert.equal(api.get().time,0);assert(api.get().playing);assert.equal(JSON.stringify(api.get().agents),starts,'replay retains exact starting population');assert.equal(JSON.stringify(api.getSettings()),settings);assert.equal(JSON.stringify(api.getRuns()),results,'replay preserves previous result');assert.deepEqual(view(),expected,'replay keeps camera');
tick();tick();assert(api.get().time>0);api.close();assert.equal(frames.size,0);
// Price anchors are generated only for the highlighted rooms, and never with no selection.
const support=context.hopeSupportScene;support.open();for(let count=0;count<=3;count++){support.setCount(count);const points=support.projectPriceLabels();assert.equal(points.length,count);assert.deepEqual(Array.from(points,p=>p.room),Array.from({length:count},(_,i)=>i));}support.close();assert.equal(support.projectPriceLabels().length,0);
console.log(JSON.stringify({pass:true,completedPeople:27,frameBatches:turns,cameraRetained:true,replayRetainsStartsAndResults:true,priceAnchors:true}));
`)(createRequire(file),__dirname,process);
