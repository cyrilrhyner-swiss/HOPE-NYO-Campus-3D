// Runs the guided visit against the actual campus and TD scene controller.
// Checks project transitions and restoration, not pixels or browser CSS.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace("this.classList={add(){},remove(){},toggle(){},contains:()=>false}","this.classList={add:(...v)=>{this.className=[...new Set([...this.className.split(/\\s+/).filter(Boolean),...v])].join(' ')},remove:(...v)=>{this.className=this.className.split(/\\s+/).filter(x=>!v.includes(x)).join(' ')},toggle:(v,f)=>{const has=this.className.split(/\\s+/).includes(v);if(f===undefined?!has:f)this.classList.add(v);else this.classList.remove(v)},contains:v=>this.className.split(/\\s+/).includes(v)}");
harness=harness.replace('let context={console,document,','let context={console,document,Event:class{constructor(type){this.type=type}},');
const tests=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
for(const file of ['hope-simulation-sessions.js','hope-td-outdoor-vegetation.js','hope-td-outdoor-geometry.js','hope-td-outdoor.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
context.hopeCampusNavigation ||= {capture:()=>context.hopeViewBridge.capture(),restore:s=>context.hopeViewBridge.apply(s),view:key=>a.goView(key),project:key=>context.hopePlanningOptions.setOption(key),stopLegacyTour(){}};
vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/hope-guided-visit-v134.js'),'utf8'),context);
const api=context.HOPEGuidedVisit,td=context.hopeTDOutdoor;
const round=v=>typeof v==='number'?Math.round(v*1e7)/1e7:Array.isArray(v)?v.map(round):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,round(x)])):v;
const equal=(x,y,label)=>assert.deepEqual(round(plain(x)),round(plain(y)),label);
const view=()=>context.hopeViewBridge.capture();
// The existing vegetation controller creates retained-tree buffers on its
// first opening; subsequent visits must reuse those buffers without leaks.
td.open('forest');td.close();
const original=view(),meshes=a.meshes.length;
assert.equal(api.stops().length,6);
api.start();assert.equal(api.get().active,true);assert.equal(api.get().stop,'campus');assert.equal(view().plan,'existing');
assert(document.body.classList.contains('hope-guided-visit'));assert(!ids.get('hopeGuidedVisit').hidden);assert(ids.get('hopeVisitBack').disabled);
api.next();assert.equal(api.get().stop,'classroom');assert.equal(view().plan,'existing');
api.next();assert.equal(api.get().stop,'extension');assert.equal(view().plan,'B');
api.next();assert.equal(api.get().stop,'rainwater');assert.equal(view().plan,'B');assert(ids.get('hopeVisitFunding').hidden);
api.next();assert.equal(api.get().stop,'garden');assert(td.get().enabled);assert.equal(td.get().mode,'pitch');assert(!ids.get('hopeVisitFunding').hidden);
api.next();assert.equal(api.get().stop,'forest');assert.equal(td.get().mode,'forest');assert.equal(ids.get('hopeVisitNext').textContent,'Finish visit');
api.previous();assert.equal(td.get().mode,'pitch');api.go('classroom');assert.equal(api.get().stop,'classroom');assert(!td.get().enabled);assert.equal(view().plan,'existing');
api.go(100);assert.equal(api.get().stop,'classroom','invalid stop leaves current view');
api.stop();equal(view(),original,'Close restores original project, camera and layers');assert(!td.get().enabled);assert(!api.get().active);assert(!document.body.classList.contains('hope-guided-visit'));assert(ids.get('hopeGuidedVisit').hidden);

// A visit started from a TD detail returns to that exact detail; closing TD
// afterwards must still return to the original campus, not a tour stop.
td.open('station:crops');td.clean(true);const priorTD=view();
api.start();assert(!td.get().enabled);api.go('forest');api.stop();
assert(td.get().enabled);assert.equal(td.get().mode,'station:crops');assert(td.get().clean);equal(view(),priorTD,'restores pre-tour TD detail');
td.close();equal(view(),original,'TD Close still restores its original campus after visit');

// Finish and Close have identical restoration; explicit manual navigation can
// end the card without rewinding the camera that the user has just chosen.
api.start('forest');api.next();assert(!api.get().active);equal(view(),original,'Finish restores original scene');
api.start('extension');const during=view();api.stop({restore:false});equal(view(),during,'manual change does not rewind scene');
context.hopeViewBridge.apply(original);
assert.equal(a.meshes.length,meshes,'visits create no geometry leaks');
assert(ids.get('hopeGuidedVisit').innerHTML.includes('HOPE will not finance these additions.'));
assert(ids.get('hopeGuidedVisit').innerHTML.includes('Close guided visit'));
console.log(JSON.stringify({pass:true,stops:6,forwardAndBack:true,originalProjectRestored:true,originalTDSessionRestored:true,fundingVisibleOnOutdoorStops:true,noMeshLeaks:true}));
`;
new Function('require','__dirname','process',harness+tests)(require,__dirname,process);
