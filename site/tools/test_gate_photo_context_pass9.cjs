// Exercise the actual initialized entrance gate and photograph-selection chain.
// Source images and camera records are not changed by the gate context.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('timeout:30000','timeout:90000');
const checks=String.raw`
const assert=require('node:assert/strict'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x)),doors=context.hopeDoorControls;
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ['hope-photo-entrance-fabric.js','hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js'])load(file);
const baseline=plain(doors.getState()),cameras=plain(a.v15Store.exportObject()).views;
const unrelated=state=>Object.fromEntries(Object.entries(state).filter(([key])=>key!=='entranceGate'));
const parts={};for(const side of ['L','R'])for(const state of ['OPEN','CLOSED']){const id='V48-ENTRY-GATE-WALL-'+side+'-'+state;parts[id]=a.meshes.find(o=>o.id===id);assert(parts[id],'gate member '+id);}
const retained=Object.values(parts).map(o=>({o,raw:o.raw,copy:new Float32Array(o.raw)}));
const pivots=a.meshes.find(o=>o.hopeIllustrativeGateHardware),mounts=a.meshes.find(o=>o.hopePhotoGateMounts);
assert(pivots&&mounts,'both the reconstructed pivots and photographed pier mounts are present');
function checkLeaves(open,photoPassage=false){
 for(const side of ['L','R'])for(const state of ['OPEN','CLOSED']){
  const part=parts['V48-ENTRY-GATE-WALL-'+side+'-'+state],active=state===(open?'OPEN':'CLOSED');
  assert.equal(part.hidden,!active,'door control keeps the selected state');
  assert.equal(a.canRender(part),active&&!photoPassage,'only visible leaves participate in rendering and picking');
 }
 assert.equal(a.canRender(pivots),!photoPassage,'reconstructed pivots follow the historical leaf display');
 assert(a.canRender(mounts),'the photographed metal tabs stay attached to the pier');
}
const banner=a.meshes.filter(o=>o.hopeMayEntranceBanner);
assert(banner.some(o=>o.hopeEntrancePrint?.key==='entryBanner')&&banner.some(o=>o.id.endsWith('SIGN-REVERSE'))&&banner.some(o=>o.id.endsWith('SIGN-TIES')));
const fence=a.meshes.find(o=>o.id==='HOPE-BOUNDARY-FENCE-BOUNDARY-RT01-POSTS-BAY-0');
const entrancePhotos=['oct26_b_tank','p_0515_0039','p_0515_0043','p_0515_0058','p_0515_0071'];
for(const priorOpen of [false,true]){
 doors.setStates({entranceGate:priorOpen});
 const prior=plain(doors.getState());
 for(const key of entrancePhotos){
  a.openCompare(key);
  assert(doors.isOpen('entranceGate'),key+' shows an open passage between the piers');
  checkLeaves(true,true);
  assert(banner.every(o=>a.canRender(o)===(key!=='oct26_b_tank')),'October shows bare wire and the May comparisons retain the hanging banner');
  assert(fence&&a.canRender(fence),'the corresponding wire remains visible');
  assert(!doors.getPickTargets().some(target=>target.key==='entranceGate'),'clear May passage has no invisible picking surface');
  assert.deepEqual(unrelated(plain(doors.getState())),unrelated(prior));
 }
 a.closeCompare();
 assert(banner.every(o=>a.canRender(o)),'ordinary entrance signage returns when the comparison closes');
 checkLeaves(priorOpen);
 assert.deepEqual(plain(doors.getState()),prior,'visitor gate state restored on exit');
}
// The May facade may be inspected from its saved camera, which sits outside
// the photo-estimated October fence line. Only the two foreground bays clear.
load('hope-photo-fence-weave.js');
const foreground=a.meshes.filter(o=>/^HOPE-BOUNDARY-FENCE-BOUNDARY-RT01-(?:TANK|RETURN)-/.test(o.id));
const gateSide=a.meshes.filter(o=>/^HOPE-BOUNDARY-FENCE-BOUNDARY-(?:0b|RT01-POSTS)-/.test(o.id));
assert(foreground.some(o=>o.hopeWovenWire)&&foreground.some(o=>o.id.endsWith('-POSTS'))&&foreground.some(o=>o.id.endsWith('-TENSION')));
a.openCompare('p_0518_0053');
assert(foreground.every(o=>!a.canRender(o))&&gateSide.some(o=>a.canRender(o)));
assert(banner.every(o=>a.canRender(o)),'the May sign is outside the saved May 0053 crop');
for(const key of ['p_0518_0057','oct26_b_tank']){
 a.openCompare(key);assert(foreground.some(o=>a.canRender(o)),'both other tank photographs use the physical fence');
}
a.openCompare('p_0518_0053');a.closeCompare();
assert(foreground.filter(o=>o.id.endsWith('-POSTS')||o.id.endsWith('-TENSION')).every(o=>a.canRender(o)),'ordinary campus restores the posts and tension strands');
const opened=plain(doors.getState());
// A deliberate same-photo close is respected through camera/selection updates.
a.openCompare('p_0515_0039');doors.setStates({entranceGate:false});checkLeaves(false);a.openCompare('p_0515_0039');assert.equal(doors.isOpen('entranceGate'),false);checkLeaves(false);a.closeCompare();assert.deepEqual(plain(doors.getState()),opened,'visitor setting from before photo returns after manual same-photo choice');
// Switching to an unrelated photo restores the previous gate setting immediately.
doors.setStates({entranceGate:false});
for(const key of ['p_0515_0058','p_0515_0071']){
 a.openCompare(key);checkLeaves(true,true);
 a.openCompare('p_0515_0054');checkLeaves(false);
 a.closeCompare();
}
doors.setStates(baseline);
for(const q of retained){assert.equal(q.o.raw,q.raw);assert.deepEqual(Array.from(q.o.raw),Array.from(q.copy),'gate context does not alter geometry');}
assert.deepEqual(plain(a.v15Store.exportObject()).views,cameras,'gate context preserves camera records');
console.log(JSON.stringify({pass:true,photos:entrancePhotos,bothLeaves:true,priorOpenAndClosedRestored:true,unrelatedDoorsPreserved:true,samePhotoManualChoiceRespected:true,geometryAndCamerasPreserved:true}));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);
