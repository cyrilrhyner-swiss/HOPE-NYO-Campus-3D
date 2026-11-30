/* Run the storm readout with the same model, event actions and storage settings as the viewer. */
const fs=require('node:fs'),path=require('node:path');
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict')")[0];
new Function('require','__dirname','process',harness+String.raw`
const assert=require('node:assert/strict');
const model=context.HopeRainModel,ui=context.HopeRainUI,panel=ids.get('hopeRainPanel');
function click(dataset){
 const source={dataset};
 for(const fn of panel.listeners.click||[])fn({target:{closest:()=>source}});
}
function check(progress,phase){
 model.setProgress(progress);ui.updateProgress(progress);
 assert.equal(ids.get('hopeRainProgress').textContent,phase);
 const weather=model.getWeatherState();
 assert.equal(panel.querySelector('[data-rain-rate]').textContent,weather.rate.toFixed(1)+' mm/h · '+weather.accumulated.toFixed(1)+' mm fallen');
 for(const id of ['RT01','RT02','RT03']){
  const result=model.storageResult(id,ui.getSettings().amount,progress,ui.getSettings().variant);
  const level=100*result.stored/result.capacity;
  assert.equal(ids.get('hopeRainPercent'+id).textContent,Math.round(level)+'%');
  assert(Math.abs(ids.get('hopeRainLevel'+id).value-level)<1e-8);
 }
}
ui.setVisible(true);
check(0,'Dry');
click({rain:'20'});check(.08,'Rain building');check(.5,'Steady rain');
click({act:'pause'});check(.5,'Paused · Steady rain');
click({act:'pause'});check(.9,'Rain easing');check(1,'Complete · after the rain');
click({act:'replay'});check(0,'Rain building');
click({rain:'0'});check(0,'Dry');
ui.applySettings({storage:{initial:{RT01:25,RT02:50,RT03:75}}});
check(0,'Dry');assert.equal(ids.get('hopeRainPercentRT03').textContent,'75%');
click({rain:'20'});
const cases=[
 ['variantA','A','12,048 L'],
 ['variantB','B','11,360 L'],
 ['variantExisting','existing','7,728 L']
];
for(const [act,variant,total] of cases){
 click({act});
 assert.equal(ui.getSettings().variant,variant);
 assert.equal(model.getAnimationState().variant,variant);
 assert(panel.innerHTML.includes('data-act="'+act+'" aria-pressed="true"'));
 for(const p of [0,.5,1]){
  model.setProgress(p);ui.updateProgress(p);
  assert.equal(panel.querySelector('[data-rain-inflow-total]').textContent,total,'potential total refers to the full storm');
 }
}
assert(panel.innerHTML.includes('Potential inflow if connected'));
assert(panel.innerHTML.includes('Catchments and connections are assumed. Tank fill uses estimated capacities.'));
assert(panel.innerHTML.includes('Uses only existing roof catchments in this estimate.'));
assert.equal(panel.querySelector('[data-rain-inflow="RT02"]').textContent,'1,686 L inflow');
ui.applySettings({variant:'existing',amount:20,storage:{runoff:.5}});
assert.equal(panel.querySelector('[data-rain-inflow-total]').textContent,'4,830 L');
assert.equal(context.__rainApi.getPaused(),true);
const codec={btoa:context.btoa,atob:context.atob};
vm.createContext(codec);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-share-view-v198.js'),'utf8'),codec);
for(const [,variant] of cases){
 const settings={...ui.getSettings(),variant};
 const shared={version:1,view:context.hopeViewBridge.capture(),simulation:{type:'rain',settings}};
 const restored=codec.HopeShareViewMath.decode(codec.HopeShareViewMath.encode(shared));
 assert.equal(restored.simulation.settings.variant,variant,'shared rain scenario survives round-trip');
 assert.equal(restored.simulation.settings.storage.runoff,.5);
}
console.log('PASS rain actions, storm readouts, stable full-storm inflow, scenario estimates and shared settings.');
`)(require,__dirname,process);
