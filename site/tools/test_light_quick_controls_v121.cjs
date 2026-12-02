// Real model/door state test. No browser/GPU or touch layout claim.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-light-quick-controls.js'),'utf8');
const unit={};vm.runInNewContext(source,unit);
const keys=unit.HopeLightDoorTargets.keys,plain=x=>JSON.parse(JSON.stringify(x));
const demo={'A-front-0':false,'A-rear-0':false,'teacher-A':false,'B-front-1':false,'B-rear-1':false,'teacher-B':false,'proposal-0':false,'proposal-1':false,'kitchen-main':false,'storage-main':false,'t01-one':false,'t02-two':false,entranceGate:true,'unknown-front-0':false};
const catalog=[{face:'rear'},{face:'courtyard'}];
assert.deepEqual(plain(keys(demo,'new','courtyard',catalog)),['proposal-1'],'proposal faces come from actual door catalog, not index order');
assert.deepEqual(plain(keys(demo,'new','rear',catalog)),['proposal-0']);
assert.deepEqual(plain(keys(demo,'A')),['A-front-0','A-rear-0','teacher-A']);
assert.deepEqual(plain(keys(demo,'B')),['B-front-1','B-rear-1','teacher-B']);
assert.deepEqual(plain(keys(demo,'B','courtyard')),['B-rear-1']);assert.deepEqual(plain(keys(demo,'B','rear')),['B-front-1']);
assert.deepEqual(plain(keys(demo,'other')),['kitchen-main','storage-main','t01-one','t02-two']);
assert.equal(keys(demo).length,12);assert(!keys(demo).includes('entranceGate'));assert(!keys(demo).includes('unknown-front-0'));
assert.deepEqual(plain(keys(demo,'invalid')),[]);assert.deepEqual(plain(keys(demo,'A','courtyard')),['A-front-0']);
// Reuse the existing full-scene harness; add only selectors/Event support needed by the new UI.
const harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict')")[0];
const integration=String.raw`
const assert=require('node:assert/strict'),plain=x=>JSON.parse(JSON.stringify(x)),a=context.__audit;
const baseQuery=El.prototype.querySelector;
El.prototype.querySelector=function(q){if(this.id==='hopeLightQuickControls'&&['select','output'].includes(q))return this.children.find(e=>e.tagName===q.toUpperCase())||null;return baseQuery.call(this,q)};
context.Event=class{constructor(type,init={}){this.type=type;Object.assign(this,init)}};
const source=ids.get('hopeLightTarget');source.value='all';source.dispatchEvent=e=>{e.target=source;for(const f of source.listeners[e.type]||[])f(e);return true};
const panel=ids.get('hopeLightPanel');for(const value of ['1','0']){const b=document.createElement('button');b.setAttribute('data-quick-power',value);panel.appendChild(b);}
const moduleSource=fs.readFileSync(path.join(__dirname,'../dist/assets/hope-light-quick-controls.js'),'utf8');vm.runInContext(moduleSource,context);
const ui=context.hopeLightQuickControls,doors=context.hopeDoorControls,initial=doors.getState();assert(ui);assert(Object.keys(initial).length>20,'real scene doors initialized');
const proposal=context.hopeR28Proposal.getData().doors;assert.equal(proposal.length,6);assert.equal(ui.get().target,'all');
const existing=context.hopeEvacuationScene.existingData();for(const room of existing){for(const door of room.doors){assert(context.HopeLightDoorTargets.keys(initial,room.block,door.face,proposal).includes(door.key),'quick side matches independently registered room doorway '+door.key+' / '+door.face);}}
const known=context.HopeLightDoorTargets.keys(initial);assert.equal(known.length,Object.keys(initial).filter(k=>k!=='entranceGate').length,'all actual room door keys classified');
doors.setStates(Object.fromEntries(Object.keys(initial).map(k=>[k,false])));
const camera=()=>{const v=a.view();return plain({cam:v.cam,dest:v.dest,savedOrbit:v.savedOrbit,key:v.activeCameraKey,photo:v.currentPhoto,fov:v.fov,roll:v.roll,nav:v.nav})},beforeCamera=camera(),raw=a.meshes.map(o=>({o,raw:o.raw})),beforeCount=a.meshes.length;
assert(ui.setTarget('new'));assert.equal(source.value,'new');assert.equal(ui.get().doorCount,6);
assert.equal(ui.setDoors(true),6);let states=doors.getState();for(const key of Object.keys(states))assert.equal(states[key],key.startsWith('proposal-'),'new target changes only proposed room doors');
assert.equal(ui.get().open,6);assert(els.filter(e=>e.dataset.quickPower!==undefined).every(e=>/^Lights (on|off)$/.test(e.textContent)&&e.getAttribute('aria-label').startsWith('New block lights ')),'compact power buttons retain explicit target accessibility labels');
let leaves=a.meshes.filter(o=>o.hopeDoorKey?.startsWith('proposal-'));assert(leaves.length>0);for(const o of leaves)assert.equal(o.hidden,o.v11DoorLeafState==='closed','existing door leaves reflect shortcut state');
// Existing aperture pools immediately follow the same actual door state.
context.hopeVisualLight.set('dark');context.hopeVisualLight.setPower(true,[6,7,8]);a.state.proposed=true;
const spill=a.meshes.find(o=>o.hopeDoorOpenKey?.startsWith('proposal-'));assert(spill,'real doorway light projection exists');assert.equal(a.canRender(spill),true,'open door aperture light becomes visible');
ui.setDoors(false);assert.equal(a.canRender(spill),false,'closing immediately removes open-door projection');ui.setDoors(true);assert.equal(a.canRender(spill),true);
const faceKeys=context.HopeLightDoorTargets.keys(states,'new','courtyard',proposal),rearKeys=context.HopeLightDoorTargets.keys(states,'new','rear',proposal);assert.equal(faceKeys.length,3);assert.equal(rearKeys.length,3);
ui.setDoors(false,'courtyard');states=doors.getState();assert(faceKeys.every(k=>!states[k]));assert(rearKeys.every(k=>states[k]));
const side=els.find(e=>e.dataset.lightDoorSide==='courtyard');assert.equal(side.getAttribute('aria-pressed'),'false');
doors.setStates({[faceKeys[0]]:true});ui.refresh();assert.equal(side.getAttribute('aria-pressed'),'mixed');ui.toggleSide('courtyard');assert(faceKeys.every(k=>doors.getState()[k]));ui.toggleSide('courtyard');assert(faceKeys.every(k=>!doors.getState()[k]));
for(const target of ['A','B','other']){doors.setStates(Object.fromEntries(Object.keys(initial).map(k=>[k,false])));assert(ui.setTarget(target));const expected=context.HopeLightDoorTargets.keys(initial,target);assert(expected.length>0);assert.equal(ui.setDoors(true),expected.length);states=doors.getState();for(const key of Object.keys(states))assert.equal(states[key],expected.includes(key),target+' changes only target doors');ui.setDoors(false);assert.equal(ui.get().open,0);}
// Proxy target reaches the original lighting handler, rather than only updating a label.
context.hopeVisualLight.setPower(false,Object.keys(context.hopeVisualLight.get().roomLights).map(Number));ui.setTarget('A');const power=els.find(e=>e.dataset.power==='1');power.closest=()=>power;for(const handler of panel.listeners.click||[])handler({target:power});const lights=context.hopeVisualLight.get().roomLights;assert.deepEqual(plain(lights.map((v,i)=>v>0?i:null).filter(i=>i!==null)),[0,1,2,10]);
ui.setTarget('all');doors.setStates({entranceGate:true});assert.equal(ui.setDoors(true),known.length);assert.equal(doors.getState().entranceGate,true);ui.setDoors(false);assert.equal(doors.getState().entranceGate,true,'close room doors never closes campus gate');
const beforeInvalid=plain(doors.getState());assert.equal(ui.setTarget('unknown'),false);assert.equal(ui.setDoors('true'),false);assert.equal(ui.setDoors(true,'unknown'),false);assert.deepEqual(plain(doors.getState()),beforeInvalid);
assert.deepEqual(camera(),beforeCamera,'target and door actions preserve camera');
ui.setTarget('B');const design=els.find(e=>e.dataset.lightPreset==='design');design.closest=()=>design;for(const handler of panel.listeners.click||[])handler({target:design});assert.equal(ui.get().target,'new','Current design programmatic target change appears in compact controls');assert.equal(ids.get('hopeLightQuickTarget').value,'new');assert.equal(a.meshes.length,beforeCount,'no duplicate door geometry');for(const {o,raw:oldRaw}of raw)assert.equal(o.raw,oldRaw,'existing geometry untouched');
const groups=els.filter(e=>e.id==='hopeLightQuickControls').length;vm.runInContext(moduleSource,context);assert.equal(els.filter(e=>e.id==='hopeLightQuickControls').length,groups,'install is idempotent');
console.log(JSON.stringify({pass:true,targets:5,realRoomDoors:known.length,proposalDoors:6,apertureProjectionFollowsDoor:true,mixedState:true,gatePreserved:true,cameraPreserved:true,geometryPreserved:true}));
`;
new Function('require','__dirname','process',harness+integration)(require,__dirname,process);
