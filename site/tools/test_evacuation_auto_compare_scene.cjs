// Real campus geometry and real UI comparison, without a renderer loop.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_evacuation_occupied.cjs'),'utf8').split("require('../dist/assets/hope-evacuation.js');")[0];
new Function('require','__dirname','process',harness+String.raw`
const api=context.hopeEvacuation,scene=context.hopeEvacuationScene,clean=x=>JSON.parse(JSON.stringify(x));
const timers=new Map();let seq=0;context.setTimeout=fn=>{timers.set(++seq,fn);return seq};context.clearTimeout=id=>timers.delete(id);context.performance.now=()=>0;
const fire=(id,type='change')=>(ids.get(id).listeners[type]||[]).forEach(fn=>fn());
api.open();ids.get('hopeEvacPreset').value='current';fire('hopeEvacPreset');const settings=JSON.stringify(api.getSettings()),people=JSON.stringify(api.get().agents),doors=JSON.stringify(context.hopeDoorControls.getState()),view=JSON.stringify(context.__audit.view());
api.compare();assert(api.getComparison().active);let slices=0;while(timers.size&&slices<50000){const [id,fn]=timers.entries().next().value;timers.delete(id);fn();slices++;}
assert(!timers.size,'comparison settles and releases its scheduled work');assert.equal(api.getComparison().phase,'complete');const results=api.getRuns();assert.equal(results.length,3);assert(results.every(r=>r.matchesCurrent),'three runs use exact original starts');assert(results.every(r=>r.complete),'all three door choices completely assemble current-school population');assert(results.every(r=>r.total===156&&r.children===150&&r.teachers===6));assert(results.every(r=>r.rooms.length===6&&r.rooms.every(room=>room.clearedAt>0)));
assert.equal(JSON.stringify(api.getSettings()),settings,'selected population, exits and playback speed preserved');assert.equal(JSON.stringify(api.get().agents),people,'visible people and playback positions preserved');assert.equal(JSON.stringify(context.hopeDoorControls.getState()),doors,'actual visible door switches restored');assert.equal(JSON.stringify(context.__audit.view()),view,'camera/layers/navigation preserved');
api.compare();assert(timers.size);api.close();assert.equal(timers.size,0,'closing cancels scheduled comparison');assert.equal(api.getComparison().phase,'idle');assert.equal(api.getRuns().length,3,'cancellation retains completed comparisons');
console.log(JSON.stringify({pass:true,slices,results:clean(results).map(r=>({doors:r.settings.exits,total:r.total,clear:r.rooms.map(x=>[x.label,x.clearedAt]),last:r.lastArrival,queue:r.peakDoorWaiting}))}));
`)(require,__dirname,process);
