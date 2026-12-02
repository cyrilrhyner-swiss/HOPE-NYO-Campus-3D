// Real campus/TD controllers and viewer handlers with a lightweight DOM.
// Browser layout, focus rendering, GPU output and native event propagation are
// checked separately; this verifies the resulting project and camera state.
const fs=require('fs'),path=require('path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace("this.classList={add(){},remove(){},toggle(){},contains:()=>false}","this.classList={add:(...v)=>{this.className=[...new Set([...this.className.split(/\\s+/).filter(Boolean),...v])].join(' ')},remove:(...v)=>{this.className=this.className.split(/\\s+/).filter(x=>!v.includes(x)).join(' ')},toggle:(v,f)=>{const has=this.className.split(/\\s+/).includes(v);if(f===undefined?!has:f)this.classList.add(v);else this.classList.remove(v)},contains:v=>this.className.split(/\\s+/).includes(v)}");
harness=harness.replace('let context={console,document,','let context={console,document,Event:class{constructor(type){this.type=type}},');
harness=harness.replace('timeout:30000','timeout:90000');
harness=harness.replace('window.__audit={meshes','draw=()=>{};window.__audit={handleModelPoint,advanceCamera:ms=>v8Tick(v8LastTick+ms),meshes');
const tests=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x));
for(const file of ['hope-simulation-sessions.js','hope-td-outdoor-vegetation.js','hope-td-outdoor-geometry.js','hope-td-outdoor.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const bridge=context.hopeCampusNavigation,td=context.hopeTDOutdoor;
// The baseline mock does not parse comma-separated selectors. Resolve the
// original camera controller's two vertical buttons for this interaction test.
const queryAll=document.querySelectorAll;document.querySelectorAll=q=>q==='#freeUp,#freeDown'?[ids.get('freeUp'),ids.get('freeDown')]:queryAll(q);
assert(bridge,'navigation bridge is integrated into the model scope');
const project=(key,expected=key)=>{assert.equal(bridge.project(key),true);assert.equal(bridge.get().project,expected);};
project('existing');assert.equal(context.hopeViewBridge.capture().plan,'existing');assert.equal(a.state.proposed,false);assert.equal(a.section.enabled,false);assert.equal(a.state.roof,true);assert.equal(bridge.get().selected,'campus');
project('hope');assert.equal(context.hopeViewBridge.capture().plan,'B');assert.equal(a.state.proposed,true);assert.equal(a.state.roofNew,true);
project('outdoor');assert.equal(td.get().mode,'3d');td.close();assert.equal(bridge.get().project,'hope');
context.innerWidth=390;project('outdoor');assert.equal(td.get().mode,'forest');project('existing');assert.equal(td.get().enabled,false);
assert.equal(bridge.project('unknown'),false);assert.equal(bridge.get().project,'existing');
// Navigation modes and reversible roof controls remain available in every
// project on a phone, including the independent TC proposal.
for(const projectKey of ['existing','hope','outdoor']){
 project(projectKey);const proposalMode=td.get().mode;
 for(const mode of ['walk','fly','pan','select','orbit']){
  assert.equal(bridge.navigate(mode),true,projectKey+' accepts '+mode);
  assert.equal(bridge.get().navigation,mode,projectKey+' reports effective '+mode);
  assert.equal(bridge.get().project,projectKey,'navigation preserves the chosen project');
  assert.equal(td.get().enabled,projectKey==='outdoor','navigation preserves proposal visibility');
  if(projectKey==='outdoor')assert.equal(td.get().mode,proposalMode,'navigation preserves the proposal detail');
  const free=mode==='walk'||mode==='fly';
  if(free){const pose=bridge.pose();assert.equal(pose.mode,mode);assert.deepEqual(plain(pose.eye),plain(a.nav.eye),'map uses the current navigation eye');assert(Math.abs(Math.hypot(pose.forward[0],pose.forward[2])-1)<1e-9,'map direction is horizontal and normalized');}
  assert.equal(ids.get('mobileNavigation').hidden,!free,'touch sticks follow free navigation');
  if(free){assert.equal(ids.get('freeUp').hidden,mode!=='fly','up button follows '+mode);assert.equal(ids.get('freeDown').hidden,mode!=='fly','down button follows '+mode);}
 }
 const modeBefore=bridge.get().navigation;
 assert.equal(bridge.navigate('unknown'),false);assert.equal(bridge.get().navigation,modeBefore,'invalid mode does not change navigation');
 bridge.setLayer('roofA',false);bridge.setLayer('roofB',false);bridge.setLayer('roofNew',false);
 assert.equal(bridge.setRoofs(true),true);
 for(const key of ['roof','roofA','roofB','roofNew'])assert.equal(bridge.get().layers[key],true,'show roofs restores '+key+' in '+projectKey);
 assert.equal(bridge.setRoofs(false),true);assert.equal(bridge.get().roofs,false,'hide roofs clears the global roof visibility');
 assert.equal(bridge.get().project,projectKey,'roof toggle preserves the project');assert.equal(td.get().enabled,projectKey==='outdoor');
 assert.equal(bridge.setRoofs(true),true);assert.equal(bridge.get().roofs,true);
}
project('existing');
assert.equal(bridge.view('unknown'),false);for(const key of ['overview','extension','nurseryInside','plan','tank','garden'])assert.equal(bridge.view(key),true,key+' view is available');
project('existing');assert.equal(a.state.roof,true,'project navigation resets roof cutaways');
// A phone on the compatibility renderer can have only two frames per second.
// Preset camera easing still settles in two seconds and reaches the real
// interior eye; movement/simulation dt remains independently capped.
bridge.view('nurseryInside');assert.equal(a.view().dest.dist,7,'interior is not scaled out of the classroom on phones');
for(let i=0;i<4;i++)a.advanceCamera(500);
assert.equal(a.view().dest,null,'camera settles after two seconds at 2 fps');
assert.equal(a.view().fov,70);assert.equal(a.view().cam.dist,7);
const interiorEye=context.hopeViewBridge.capture().eye;
// Block A's established V33 registration shifts the original eye +2.683709 m
// along X; the displayed camera must use that registered room position.
[53.23370903264467,1.72,32.75].forEach((n,i)=>assert(Math.abs(interiorEye[i]-n)<1e-6,'nursery interior eye axis '+i+'; actual '+interiorEye));
bridge.transition({yaw:-2,el:.7,dist:35,t:[32,1,28]});for(let i=0;i<6;i++)a.advanceCamera(500);
assert.equal(a.view().dest,null,'bridge camera transitions use elapsed time too');
assert.equal(a.view().cam.dist,35);
project('existing');
assert.equal(bridge.workspace('inspect'),true);assert.equal(ids.get('main').dataset.panel,'inspect');bridge.closeWorkspace();assert(ids.get('main').classList.contains('panels-closed'));assert.equal(bridge.workspace('unknown'),false);

// Refine only the DOM operations needed by the new UI. The original scene has
// already been constructed using the shared baseline harness above.
const proto=Object.getPrototypeOf(document.body),htmlSetter=Object.getOwnPropertyDescriptor(proto,'innerHTML').set;
Object.defineProperty(proto,'innerHTML',{get(){return this._html||''},set(h){this.children=[];htmlSetter.call(this,h)},configurable:true});
proto.matches=function(selector){return selector.split(',').some(raw=>{const q=raw.trim();if(q.startsWith('#'))return this.id===q.slice(1);if(q.startsWith('.'))return this.classList.contains(q.slice(1));const m=q.match(/^\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]$/);if(m)return m[2]===undefined?Object.hasOwn(this.attrs,m[1]):this.attrs[m[1]]===m[2];return this.tagName.toLowerCase()===q;});};
proto.closest=function(q){let node=this;while(node){if(node.matches(q))return node;node=node.parentElement;}return null;};
proto.querySelectorAll=function(q){const result=[];const walk=node=>{for(const child of node.children||[]){if(child.matches(q))result.push(child);walk(child);}};walk(this);return result;};
proto.querySelector=function(q){return this.querySelectorAll(q)[0]||null;};
context.location.search='';context.location.hash='';
for(const file of ['hope-adaptive-quality.js','hope-guided-visit-v134.js','hope-document-catalog-v134.js','hope-simple-viewer-v134.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context);
const viewer=context.HOPESimpleViewer;assert(viewer);
const quality=ids.get('hopeHeaderQuality'),savedPose=plain(a.view());assert(quality);
const contextText=()=>ids.get('hopeSimpleContext').textContent;
let introPlaying=true;
context.hopeConstructionIntro={get:()=>({active:introPlaying})};
context.hopeRenderStats.detailLoading=true;
viewer.sync();assert.match(contextText(),/Existing school/,'automatic detail loading leaves the opening context stable');
introPlaying=false;
viewer.sync();assert.equal(contextText(),'Loading model detail…','the normal viewer still reports pending detail');
context.hopeRenderStats.detailLoading=false;
for(const tier of ['high','low']){
 quality.value=tier;for(const fn of quality.listeners.change||[])fn({target:quality});
 assert.equal(context.hopeAdaptiveQuality.get().mode,tier);assert.equal(context.hopeRenderStats.quality,tier);
 assert.deepEqual(plain(a.view()),savedPose,'changing the visible quality setting preserves the view');
}
introPlaying=true;
context.hopeRenderStats.detailLoading=true;
viewer.sync();assert.equal(contextText(),'Loading model detail…','a visitor’s quality change still shows feedback during the intro');
context.hopeRenderStats.detailLoading=false;
delete context.hopeConstructionIntro;
viewer.project('hope');
for(let i=0;i<6;i++)a.advanceCamera(500);
const comparisonCamera=plain(a.view().cam);
const compareButton=ids.get('hopeCompareExtension');
assert.equal(compareButton.hidden,false);
for(const [key,label] of [['existing','Show planned classrooms'],['hope','Show school today']]){
 compareButton.onclick();
 assert.equal(bridge.get().project,key);
 assert.equal(bridge.get().cameraKey,'extension');
 assert.equal(compareButton.textContent,label);
 assert.deepEqual(plain(a.view().cam),comparisonCamera,'before and after use the same camera');
 assert.equal(a.view().dest,null,'comparison does not start a camera transition');
}
viewer.project('existing');
assert.equal(compareButton.hidden,true,'comparison is scoped to the extension view');

// Exercise the actual quick-control event handlers, not only their bridge.
// Closing an open panel synchronizes the select; the chosen value must be
// captured before that synchronization can restore its previous value.
for(const projectKey of ['existing','hope','outdoor']){
 viewer.project(projectKey);
 const modeSelect=ids.get('hopeNavigationMode'),roofButton=ids.get('hopeQuickRoofs');
 assert(modeSelect&&roofButton,'quick camera and roof controls exist');
 for(const mode of ['walk','fly','pan','select','orbit']){
  viewer.openPanel('views');modeSelect.value=mode;
  for(const fn of modeSelect.listeners.change||[])fn({target:modeSelect});
  assert.equal(bridge.get().navigation,mode,'select handler applies '+mode+' in '+projectKey);
  assert.equal(modeSelect.value,mode,'select reflects the resulting navigation mode');
  assert.equal(viewer.get().panel,null,'changing navigation closes the menu');
  assert.equal(document.activeElement,ids.get('view'),'navigation returns keyboard focus to the canvas');
  assert.equal(viewer.get().project,projectKey);assert.equal(td.get().enabled,projectKey==='outdoor');
 }
 bridge.setRoofs(true);viewer.sync();roofButton.onclick();
 assert.equal(bridge.get().roofs,false,'quick roof click hides roofs');assert.equal(roofButton.textContent,'Show roofs');
 roofButton.onclick();assert.equal(bridge.get().roofs,true,'second quick roof click shows roofs');assert.equal(roofButton.textContent,'Hide roofs');
 assert.equal(viewer.get().project,projectKey);assert.equal(td.get().enabled,projectKey==='outdoor');
}
viewer.project('existing');
// The mock DOM omits text nodes between tags. Supply the native Measure
// button's text sibling so the real distance readout can update both labels.
const measureIcon = document.querySelector('#cadMeasure .cad-icon');
measureIcon.nextSibling = document.createTextNode('Measure');
const measure = ids.get('hopeQuickMeasure'), section = ids.get('hopeQuickSection');
const measurePanel = ids.get('cadMeasurePanel'), sectionPanel = ids.get('cadCutPanel');
assert(measure && section, 'both CAD tools have a direct shortcut');
function nativeClick(id) {
 const button = ids.get(id);
 for (const fn of button.listeners.click) fn({type:'click', target:button});
}
measure.onclick();
assert.equal(measurePanel.hidden, false, 'Measure shows the picking instructions');
assert.equal(ids.get('cadMeasure').getAttribute('aria-pressed'), 'true');
assert.equal(measure.getAttribute('aria-pressed'), 'true');
a.handleModelPoint([1,2,3]);
a.handleModelPoint([4,6,3]);
assert.equal(ids.get('cadDistance').textContent, '5.00 m', 'two 3D model points produce a metric distance');
nativeClick('cadClearMeasure');
assert.equal(ids.get('cadDistance').textContent, '—');
measure.onclick();
assert(measurePanel.hidden && !ids.get('main').classList.contains('cad-picking'));
assert.equal(measure.getAttribute('aria-pressed'), 'false');
measure.onclick();
section.onclick();
assert(a.section.enabled && !sectionPanel.hidden && measurePanel.hidden);
assert(!ids.get('main').classList.contains('cad-picking'), 'switching to Section releases point picking');
assert.equal(measure.getAttribute('aria-pressed'), 'false');
assert.equal(section.getAttribute('aria-pressed'), 'true');
nativeClick('cadCloseCut');
assert(a.section.enabled && sectionPanel.hidden, 'closing settings preserves the cut');
section.onclick();
assert(a.section.enabled && !sectionPanel.hidden, 'the shortcut reopens settings for the current cut');
section.onclick();
assert(!a.section.enabled && sectionPanel.hidden, 'pressing Section again turns it off');
section.onclick();
nativeClick('cadCutOff');
assert(!a.section.enabled && sectionPanel.hidden);
assert.equal(section.getAttribute('aria-pressed'), 'false', 'turning the cut off in its own panel updates the shortcut');
const act=name=>{const button=new El('button');button.setAttribute('data-action',name);ids.get('hopeSimplePanelContent').appendChild(button);for(const fn of ids.get('hopeSimplePanel').listeners.click||[])fn({target:button});};
viewer.openPanel('views');assert.equal(viewer.get().panel,'views');assert.equal(ids.get('hopeSimplePanel').hidden,false);
act('view:extension');assert.equal(viewer.get().project,'hope');assert.equal(viewer.get().panel,null);assert(contextText().includes('Three additional classrooms'));
viewer.openPanel('views');act('view:nurseryInside');assert.equal(viewer.get().project,'existing');
viewer.project('outdoor');assert.equal(td.get().mode,'forest');assert(contextText().includes('HOPE will not finance'));
viewer.openPanel('views');assert(ids.get('hopeSimplePanelContent').innerHTML.includes('40 × 20 m'));act('td:pitch');assert.equal(td.get().mode,'pitch');
viewer.openPanel('views');act('td:station:worms');assert.equal(td.get().mode,'station:worms');
viewer.openPanel('documents');assert(ids.get('hopeSimplePanelContent').innerHTML.includes('Download project PDF'));assert(ids.get('hopeSimplePanelContent').innerHTML.includes('HOPE will not finance'));
viewer.project('existing');assert.equal(viewer.get().panel,null);assert.equal(td.get().enabled,false);

// A tour emits changes on window. The simple header must follow every stop,
// including those before TD emits any of its own subscription events.
context.HOPEGuidedVisit.start();context.HOPEGuidedVisit.go('extension');assert.equal(viewer.get().project,'hope');assert(contextText().includes('Three additional classrooms'),'tour updates the visible project context');
viewer.openPanel('views');context.HOPEGuidedVisit.go('classroom');assert.equal(viewer.get().panel,null,'tour step closes the view menu');assert(contextText().includes('Existing school'));
viewer.project('outdoor');assert.equal(context.HOPEGuidedVisit.get().active,false,'manual project navigation ends the tour');assert.equal(viewer.get().project,'outdoor');
viewer.project('existing');
console.log(JSON.stringify({pass:true,projectModes:3,desktopAndPhoneOutdoorDefaults:true,viewPresets:6,navigationModesAcrossProjects:true,phoneTouchControls:true,quickControlEventHandlers:true,quickMeasureAndSection:true,reversibleRoofControls:true,phoneInteriorEyeAndFOV:true,presetTransitionsAtTwoFPS:true,advancedWorkspace:true,viewerActionHandlers:true,documentPanel:true,tourHeaderAndMenuSync:true}));
`;
new Function('require','__dirname','process',harness+tests)(require,__dirname,process);
