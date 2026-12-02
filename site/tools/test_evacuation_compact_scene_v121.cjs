'use strict';
// Exercises the actual UI and current-campus comparison with the existing model harness.
// DOM behaviour only: phone pixel layout is verified separately in the browser.
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_evacuation_occupied.cjs'),'utf8').split("require('../dist/assets/hope-evacuation.js');")[0];
new Function('require','__dirname','process',harness+String.raw`
const api=context.hopeEvacuation;
const timers=new Map();let seq=0;
context.setTimeout=fn=>{timers.set(++seq,fn);return seq};context.clearTimeout=id=>timers.delete(id);context.performance.now=()=>0;
const fire=(id,type='change')=>(ids.get(id).listeners[type]||[]).forEach(fn=>fn());
// Route planning runs in timer slices before the comparison button is enabled.
function finishRouteSetup() {
 let slices=0;
 while(api.get().preparing && timers.size) {
  assert(++slices<10000,'route setup must finish');
  const [id,run]=timers.entries().next().value;
  timers.delete(id);
  run();
 }
 assert.equal(api.get().setupPhase,'ready');
}
api.open();ids.get('hopeEvacPreset').value='current';fire('hopeEvacPreset');
finishRouteSetup();
const panel=ids.get('hopeEvacPanel'),card=ids.get('hopeEvacCompactResults'),rows=ids.get('hopeEvacCompactRows');
assert.equal(card.hidden,true,'no empty results card');
assert(card.className.split(' ').includes('simMobileQuick'),'summary uses the existing collapsed-phone visibility rule');
const people=JSON.stringify(api.get().agents),settings=JSON.stringify(api.getSettings());
api.compare();let slices=0;
while(timers.size&&slices<50000){const [id,fn]=timers.entries().next().value;timers.delete(id);fn();slices++;}
assert.equal(timers.size,0);assert.equal(api.getComparison().phase,'complete');
const results=api.getRuns(),best=Math.min(...results.map(r=>r.lastArrival));
assert.equal(results.length,3);assert(results.every(r=>r.complete&&r.matchesCurrent));
assert.equal(card.hidden,false);assert.equal(rows.children.length,3);
for(const row of rows.children){
 const result=results.find(r=>r.settings.exits===row.dataset.choice);
 assert.equal(row.dataset.status,'complete');assert.equal(row.children[0].scope,'row');
 const delta=result.lastArrival-best,fastest=delta<.025;
 assert.equal(row.dataset.fastest,String(fastest));
 assert.equal(row.children[1].textContent,result.lastArrival.toFixed(1)+' s'+(fastest?' · quickest':' · +'+delta.toFixed(1)+' s'));
}
assert.equal(JSON.stringify(api.getSettings()),settings);assert.equal(JSON.stringify(api.get().agents),people,'summary rendering preserves playback positions');
assert.equal(ids.get('hopeEvacRuns').children.length,3,'full detailed results remain available');
// Forward View details through the existing mobile toggle, preserving its aria/label handler.
let collapsed=true,toggleClicks=0,scrolled=0;
panel.classList={contains:name=>name==='simMobileCollapsed'&&collapsed,remove:name=>{if(name==='simMobileCollapsed')collapsed=false}};
const toggle=new El('button');toggle.className='simMobileToggle';toggle.click=()=>{toggleClicks++;collapsed=false};panel.appendChild(toggle);
const details=query('.evacCompare')[0];details.scrollIntoView=()=>scrolled++;
fire('hopeEvacViewResults','click');assert.equal(toggleClicks,1);assert.equal(collapsed,false);assert.equal(scrolled,1);
api.applySettings({...api.getSettings(),count:20,roomCounts:{}});
finishRouteSetup();
assert(rows.children.every(r=>r.dataset.status==='not-run'),'a new population cannot inherit an old quickest choice');
assert.match(ids.get('hopeEvacCompactNote').textContent,/No result for these starts/);
assert.equal(ids.get('hopeEvacRuns').children.length,3,'old detailed records remain visible as unmatched');
fire('hopeEvacClearRuns','click');assert.equal(card.hidden,true);assert.equal(api.getRuns().length,0);
api.close();assert.equal(timers.size,0);
console.log(JSON.stringify({pass:true,slices,matchingResults:results.length,summaryRows:rows.children.length,detailToggleClicks:toggleClicks}));
`)(require,__dirname,process);
