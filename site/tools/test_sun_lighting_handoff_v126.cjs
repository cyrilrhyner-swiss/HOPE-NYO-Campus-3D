// Actual model daylight and UI handlers, with the same lightweight DOM as integration QA.
const fs=require('node:fs');
const harness=fs.readFileSync(__dirname+'/test_simulation_integration_v70.cjs','utf8').split("const assert=require('node:assert/strict')")[0].replace('meshes,canRender,state,section','meshes,canRender,hopeEffectiveDaylight,state,section').replaceAll('timeout:30000','timeout:120000').replace('MutationObserver:class{observe(){}}',"MutationObserver:class{constructor(fn){this.fn=fn}observe(node){if(node.id==='hopeLightPanel')(node._visibilityObservers||=[]).push(this.fn)}disconnect(){}}");
const tests=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x)),light=context.hopeVisualLight;
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js'])vm.runInContext(fs.readFileSync(__dirname+'/../dist/assets/'+file,'utf8'),context);
const sun=context.hopeSunSimulation,panel=ids.get('hopeLightPanel'),toggle=ids.get('hopeLightButton');
const fire=(node,type,event={})=>{for(const f of node.listeners[type]||[])f({target:node,...event})};
const preset=value=>{const b=els.find(e=>e.dataset.light===value);assert(b);b.closest=()=>b;fire(panel,'click',{target:b});};
const closeButton=els.find(e=>e.className==='lightClose');closeButton.closest=()=>closeButton;closeButton.classList.contains=k=>k==='lightClose';
const all=Array.from({length:15},(_,i)=>i),camera=plain(a.view());
const seed=()=>{sun.set({date:'2026-11-10',minutes:1100,northOffset:68,enabled:true});assert(a.hopeEffectiveDaylight()<.2,'setup exposes the previously persistent solar dusk multiplier');return plain(sun.get());};
light.set('normal');const selected=seed();fire(toggle,'click');assert(!panel.hidden);assert.equal(sun.get().enabled,false,'opening Lighting stops previous solar shading');assert.equal(a.hopeEffectiveDaylight(),1,'Day is full daylight even after Sun sunset');
preset('dark');light.setPower(true,all);assert.equal(a.hopeEffectiveDaylight(),.1);fire(panel,'click',{target:closeButton});assert(panel.hidden);assert.equal(a.hopeEffectiveDaylight(),1);assert(light.get().roomLights.every(v=>v===0));
for(const key of ['date','minutes','northOffset','shadows','speed'])assert.equal(sun.get()[key],selected[key],'solar selection retained: '+key);
sun.set({enabled:true});assert.equal(sun.get().minutes,selected.minutes,'returning to Sun can re-enable the selected time');assert(a.hopeEffectiveDaylight()<.2);
fire(toggle,'click');sun.set({enabled:true});preset('normal');assert.equal(sun.get().enabled,false,'an explicit Day click takes priority over solar');assert.equal(a.hopeEffectiveDaylight(),1);
light.setKeepOnLeave(true);preset('dark');light.setPower(true,all);sun.set({enabled:true});context.hopeSimulationToolbar.close();assert.equal(sun.get().enabled,false,'Keep retains chosen Lighting, not unrelated solar multiplication');assert.equal(a.hopeEffectiveDaylight(),.1);assert(light.get().roomLights.every(Boolean));
light.setKeepOnLeave(false);panel.hidden=false;sun.set({enabled:true});light.beginRain();const rainy=plain(light.get());light.close();assert.equal(light.get().mode,rainy.mode);assert.deepEqual(plain(light.get().roomLights),rainy.roomLights,'active rain lamps stay on');light.endRain();assert.equal(a.hopeEffectiveDaylight(),1,'default exit restores real daylight after rain');assert(light.get().roomLights.every(v=>v===0));
light.setKeepOnLeave(true);panel.hidden=false;preset('dark');light.setPower(true,all);const retained=plain(light.get());light.beginRain();light.close();light.endRain();assert.deepEqual(plain(light.get()),retained);assert.equal(a.hopeEffectiveDaylight(),.1);
// Simulate the browser's deferred hidden-attribute callbacks after a same-turn share-view handoff.
light.setKeepOnLeave(false);panel.hidden=true;fire(toggle,'click');for(const fn of panel._visibilityObservers||[])fn();
light.close();sun.open();sun.set({enabled:true,minutes:900});for(const fn of panel._visibilityObservers||[])fn();
assert.equal(sun.get().enabled,true,'a deferred Lighting observer cannot switch off the newly selected Sun view');assert.equal(sun.get().minutes,900);
assert.deepEqual(plain(a.view()),camera,'light handoffs preserve camera, navigation, layers and photo state');
console.log(JSON.stringify({pass:true,actualDaylightAfterSolarSunset:1,keepNight:.1,preservedSolarSelection:true,preservedRain:true,preservedView:true}));
`;
new Function('require','__dirname','process',harness+tests)(require,__dirname,process);
