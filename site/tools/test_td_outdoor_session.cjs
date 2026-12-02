// Run the actual inline scene and outdoor controller in the existing lightweight
// Node model harness. This checks restoration/session ownership, not browser pixels.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace("this.classList={add(){},remove(){},toggle(){},contains:()=>false}","this.classList={add:(...v)=>{this.className=[...new Set([...this.className.split(/\\s+/).filter(Boolean),...v])].join(' ')},remove:(...v)=>{this.className=this.className.split(/\\s+/).filter(x=>!v.includes(x)).join(' ')},toggle:(v,f)=>{const has=this.className.split(/\\s+/).includes(v);if(f===undefined? !has:f)this.classList.add(v);else this.classList.remove(v)},contains:v=>this.className.split(/\\s+/).includes(v)}");
harness=harness.replace('let context={console,document,','let context={console,document,Event:class{constructor(type){this.type=type}},');
harness=harness.replace('window.__audit={','window.__audit={testCamera:p=>{Object.assign(cam,p);syncNavigationEye()},');
const tests=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
for(const file of ['hope-geo-reference.js','hope-solar-math.js','hope-sun-simulation.js','hope-simulation-sessions.js','hope-construction-timeline.js','hope-evacuation.js','hope-living-school.js','hope-airflow-co2.js','hope-support-school.js','hope-td-outdoor-vegetation.js','hope-td-outdoor-geometry.js'])load(file);
for(const [id,value]of Object.entries({hopeEvacExits:'both',hopeEvacCount:'48',hopeLivingActivity:'gathering',hopeLivingDensity:'reduced',hopeAirRoom:'0',hopeAirDirection:'forward'}))ids.get(id).value=value;
const api=context.hopeTDOutdoor,sessions=context.hopeSimulationSessions;
assert.equal(context.TD_OUTDOOR_GEOMETRY,undefined,'ordinary campus setup does not build the separate proposal geometry');
assert(a.meshes.every(o=>!o.id.startsWith('TD-')));
const deepLink=process.argv.includes('--deep-link');
if(deepLink)context.location.search='?outdoor=td&view=pitch';
load('hope-td-outdoor.js');
if(deepLink){
 assert(api.get().enabled&&api.get().mode==='pitch','direct link builds and opens the requested proposal view');
 api.close();
}else{
 assert.equal(context.TD_OUTDOOR_GEOMETRY,undefined,'initializing the outdoor controls alone builds no geometry');
 context.hopeCampusNavigation.project('outdoor');
 assert(api.get().enabled&&api.get().mode==='3d','the project picker builds and opens the proposal');
 api.close();
}
const geo=context.TD_OUTDOOR_GEOMETRY;
const vegetation=context.hopeTDVegetation;
function checkVegetation(active){const r=vegetation.getReport();assert.equal(r.enabled,active);assert.equal(r.error,null);assert.equal(r.proposedRemovalCount,4);assert.equal(r.trees.length,4);for(const pair of vegetation.getPairs()){assert.equal(pair.source.hidden,active?true:originals.find(p=>p.o===pair.source).hidden,'source batch hides only during proposal');assert.equal(pair.mesh.hidden,!active,'retained-only batch follows proposal visibility');}for(const tree of r.trees)assert.equal(vegetation.isRemoved(tree.id),active);}
const allMeshCount=a.meshes.length;
const originals=a.meshes.filter(o=>!o.id.startsWith('TD-')).map(o=>({o,raw:o.raw,hidden:o.hidden}));
const snapshot=()=>({cam:plain(a.view().cam),dest:plain(a.view().dest),savedOrbit:plain(a.view().savedOrbit),activeCameraKey:a.view().activeCameraKey,speed:a.nav.speed,capture:plain(context.hopeViewBridge.capture()),mode:a.nav.mode,eye:[...a.nav.eye],rootClass:ids.get('main').className,panel:ids.get('main').dataset.panel,only:a.view().v8Only});
const equal=(x,y,label)=>{
 // Floating-point orbit reconstruction differs at ~1e-14, not a visual change.
 const round=v=>typeof v==='number'?Math.round(v*1e9)/1e9:Array.isArray(v)?v.map(round):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,t])=>[k,round(t)])):v;
 assert.deepEqual(round(x),round(y),label);
};
assert.equal(api.get().title,'TC LTD Rwanda extension idea');
assert.equal(api.get().financing,'HOPE will not finance these additions.');
assert(!api.get().enabled&&geo.objects.every(o=>o.hidden));
const initial=snapshot();
api.open();checkVegetation(true);assert.equal(api.get().enabled,true);assert.deepEqual(plain(sessions.active()),['td-outdoor']);assert(geo.objects.every(o=>!o.hidden));
api.setView('plan');assert.equal(api.get().mode,'plan');assert(a.view().cam.el>1.56);
for(const mode of ['pitch','forest']){api.setView(mode);assert.equal(api.get().mode,mode);equal(a.view().cam.t,geo.camera[mode].t,mode+' target');}
for(const station of geo.stations){api.setView('station:'+station.id);assert.equal(api.get().mode,'station:'+station.id);equal(a.view().cam.t,station.camera?.t||station.position,'station focus '+station.id);}
api.setView('3d');checkVegetation(true);
api.clean(true);assert(api.get().clean);assert(document.body.classList.contains('td-clean-body'));assert(ids.get('tdOutdoorPanel').hidden);assert(!ids.get('tdOutdoorBanner').hidden);assert(!ids.get('tdOutdoorToolbar').hidden);
api.close();checkVegetation(false);assert(!api.get().enabled&&!api.get().clean);assert(!document.body.classList.contains('td-clean-body'));assert(geo.objects.every(o=>o.hidden));equal(snapshot(),initial,'ordinary close restores camera, layers and workspace');
api.close();equal(snapshot(),initial,'repeated close is a no-op');
for(const mode of ['walk','fly']){a.setNavigationMode(mode,false);a.testCamera({yaw:1.27,el:mode==='walk'?-.14:.23});const prior=snapshot();api.open();api.setView('plan');api.close();equal(snapshot(),prior,mode+' camera/navigation restore');}
a.setNavigationMode('orbit',false);
a.openCompare();const photo=snapshot();api.open();api.clean(true);api.close();equal(snapshot(),photo,'photo camera and layers restore');a.closeCompare();
const apis={construction:context.hopeConstructionControls,evacuation:context.hopeEvacuation,living:context.hopeLivingSchool,airflow:context.hopeAirflowCO2,support:context.hopeSupportSchool};
let pairs=0;
for(const [name,B]of Object.entries(apis)){
 let prior=snapshot();api.open();api.clean(true);B.open();assert.deepEqual(plain(sessions.active()),[name]);assert(!api.get().enabled&&!api.get().clean);assert(geo.objects.every(o=>o.hidden));B.close();equal(snapshot(),prior,'outdoor -> '+name+' restores original');pairs++;
 prior=snapshot();B.open();api.open();assert.deepEqual(plain(sessions.active()),['td-outdoor']);api.close();equal(snapshot(),prior,name+' -> outdoor restores original');pairs++;
}
const repeatedMeshCount=a.meshes.length;
for(let i=0;i<5;i++){api.open();checkVegetation(true);api.setView(i%2?'3d':'plan');api.close();checkVegetation(false);}
assert.equal(a.meshes.length,repeatedMeshCount,'repeat open/close does not leak scene meshes');
for(const {o,raw,hidden}of originals){assert.equal(o.raw,raw,'source geometry not replaced');if(o.hopeRain)continue;assert.equal(o.hidden,hidden,'source visibility remains unchanged');}
assert(geo.objects.every(o=>o.hidden));assert.deepEqual(plain(sessions.active()),[]);
assert(ids.get('tdOutdoorSection').innerHTML.includes('TC LTD Rwanda extension idea'));
assert(ids.get('tdOutdoorPanel').innerHTML.includes('HOPE will not finance these additions.'));
// Real proposal handlers at phone dimensions: menus are opt-in and choosing a
// place immediately returns the canvas area. The harness checks state/ARIA;
// responsive pixels and touch hit areas are verified in the browser separately.
const tap=id=>{const node=ids.get(id);assert(node,'control exists: '+id);assert.equal(typeof node.onclick,'function','control has an action: '+id);node.onclick();};
const resize=(w,h)=>{context.innerWidth=w;context.innerHeight=h;context.dispatchEvent(new context.Event('resize'));};
const phoneIds=['tdMobileControls','tdMobileSheet','tdMobilePlaces','tdMobileExit'];
for(const id of phoneIds)assert(ids.has(id),'mobile control exists: '+id);
let mobileCases=0;
for(const [w,h]of [[390,844],[844,390]]){
 resize(w,h);const before=snapshot();
 tap('tdOutdoorOpen');checkVegetation(true);
 assert.equal(api.get().mode,'forest','phone entry opens the relevant forest view');
 assert(document.body.classList.contains('td-outdoor-mobile'),'mobile body layout enabled');
 assert(ids.get('main').classList.contains('td-outdoor-mobile'),'mobile model layout enabled');
 assert.equal(ids.get('tdMobileControls').hidden,false,'compact phone controls visible');
 assert.equal(ids.get('tdMobileSheet').hidden,true,'large menu starts closed');
 assert.equal(ids.get('tdMobilePlaces').getAttribute('aria-expanded'),'false','closed menu is announced');
 for(const id of ['tdOutdoorPanel','tdOutdoorBanner','tdOutdoorToolbar'])assert(ids.get(id).hidden,'desktop overlay is hidden: '+id);
 const forestDistance=geo.camera.forest.dist*(h>=w?1:1.1);
 assert(Math.abs(a.view().cam.dist-forestDistance)<1e-8,'forest is not zoomed out by the old blanket phone multiplier');
 tap('tdMobilePlaces');assert(!ids.get('tdMobileSheet').hidden,'Explore explicitly reveals the menu');
 assert.equal(ids.get('tdMobilePlaces').getAttribute('aria-expanded'),'true');
 tap('tdMobileSheetClose');assert(ids.get('tdMobileSheet').hidden);assert.equal(document.activeElement.id,'tdMobilePlaces','menu close restores focus');
 for(const station of geo.stations){
  tap('tdMobilePlaces');assert(!ids.get('tdMobileSheet').hidden);
  tap('tdMobileStation-'+station.id);assert.equal(api.get().mode,'station:'+station.id);
  assert(ids.get('tdMobileSheet').hidden,'place selection closes menu');
  assert.equal(ids.get('tdMobilePlaces').getAttribute('aria-expanded'),'false');
  assert.equal(ids.get('tdMobileStation-'+station.id).getAttribute('aria-pressed'),'true');
  assert.equal(ids.get('tdMobileForest').getAttribute('aria-pressed'),'true');
  equal(a.view().cam.t,station.camera?.t||station.position,'mobile station target '+station.id);
 }
 tap('tdMobilePlaces');tap('tdMobilePitch');assert.equal(api.get().mode,'pitch');assert(ids.get('tdMobileSheet').hidden);
 assert.equal(ids.get('tdMobilePitch').getAttribute('aria-pressed'),'true');assert.equal(ids.get('tdMobileForest').getAttribute('aria-pressed'),'false');
 tap('tdMobileForest');assert.equal(api.get().mode,'forest');
 tap('tdMobilePlaces');for(const fn of ids.get('view').listeners.pointerdown||[])fn({});assert(ids.get('tdMobileSheet').hidden,'touching model dismisses the sheet');
 tap('tdMobilePlaces');const cameraBeforeResize=plain(a.view().cam);resize(h,w);assert(ids.get('tdMobileSheet').hidden,'orientation change closes the sheet');equal(plain(a.view().cam),cameraBeforeResize,'resize does not reset the chosen camera');
 tap('tdMobileExit');checkVegetation(false);assert(!api.get().enabled);
 assert(!document.body.classList.contains('td-outdoor-mobile'));assert(!ids.get('main').classList.contains('td-outdoor-mobile'));
 assert(ids.get('tdMobileControls').hidden&&ids.get('tdMobileSheet').hidden,'phone controls disappear on exit');
 equal(snapshot(),before,'phone exit restores original camera, layers and workspace');mobileCases++;
}
// Changing between phone and desktop while open keeps the camera and switches
// the presentation without leaving either set of controls stranded.
resize(390,844);tap('tdOutdoorOpen');tap('tdMobilePlaces');const mobileCamera=plain(a.view().cam);
resize(1200,800);assert(!document.body.classList.contains('td-outdoor-mobile'));assert(ids.get('tdMobileControls').hidden);assert(!ids.get('tdOutdoorPanel').hidden);equal(plain(a.view().cam),mobileCamera,'desktop transition preserves camera');
resize(390,844);assert(document.body.classList.contains('td-outdoor-mobile'));assert(ids.get('tdOutdoorPanel').hidden);assert(ids.get('tdMobileSheet').hidden);tap('tdMobileExit');
resize(1200,800);assert.equal(a.meshes.length,repeatedMeshCount,'mobile toggles create no geometry leaks');
console.log(JSON.stringify({pass:true,sessionTransitions:pairs,navigationModes:3,mobileCases,mobileStationSelections:geo.stations.length*mobileCases,phoneMenusCollapsed:true,phoneExitRestoration:true,resizePreservesCamera:true,photoRestoration:true,cleanModeRestoration:true,noMeshLeaks:true,proposedMeshes:geo.objects.length}));
`;
new Function('require','__dirname','process',harness+tests)(require,__dirname,process);
