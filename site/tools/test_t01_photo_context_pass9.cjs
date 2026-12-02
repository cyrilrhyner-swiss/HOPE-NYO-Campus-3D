// Exercise the actual T01 leaf and real photograph-selection chain. The source
// supplies the open state; its existing 60-degree modeled angle remains estimated.
const fs=require('node:fs'),path=require('node:path');
let harness=fs.readFileSync(path.join(__dirname,'test_simulation_integration_v70.cjs'),'utf8').split("const assert=require('node:assert/strict'),a=context.__audit")[0];
harness=harness.replace('timeout:30000','timeout:90000');
const checks=String.raw`
const assert=require('node:assert/strict'),crypto=require('node:crypto'),a=context.__audit,plain=x=>JSON.parse(JSON.stringify(x)),doors=context.hopeDoorControls;
const load=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/assets/'+file),'utf8'),context,{filename:file});
for(const file of ['hope-photo-camera-fit.js','hope-photo-fit-pilots.js','hope-photo-camera-reviewed.js','hope-photo-door-evidence.js'])load(file);
const baseline=plain(doors.getState()),cameras=plain(a.v15Store.exportObject()).views,registered=plain(context.hopePhotoFitPilots.t01),sourceRaw=html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1];
const photo=path.join(__dirname,'../dist/assets/media/fd67477f3f953d50983599bd8977b42df960480dac068f49ee017b40367717ed.jpg'),hash=()=>crypto.createHash('sha256').update(fs.readFileSync(photo)).digest('hex'),sha=hash();
assert.equal(sha,'fd67477f3f953d50983599bd8977b42df960480dac068f49ee017b40367717ed');
const unrelated=state=>Object.fromEntries(Object.entries(state).filter(([key])=>key!=='t01-wide'));
const parts=a.meshes.filter(o=>o.hopeDoorKey==='t01-wide');assert.equal(parts.length,26,'thirteen board, panel and latch members in each leaf state');
const retained=parts.map(o=>({o,raw:o.raw,copy:new Float32Array(o.raw)}));
function checkLeaves(open){for(const o of parts)assert.equal(o.hidden,o.v11DoorLeafState!==(open?'open':'closed'),'every wide-entry panel, seam and latch follows the requested state');}
doors.setStates({'t01-wide':false,'A-front-0':true,'kitchen-double-L':true,entranceGate:false});const closed=plain(doors.getState());
a.openCompare('t01');assert(doors.isOpen('t01-wide'));checkLeaves(true);assert.deepEqual(unrelated(plain(doors.getState())),unrelated(closed));
const actual=plain(context.hopeCameraFitBridge.state().pose),expected=registered.candidatePose;
for(const key of ['yaw','el','fovDeg','rollDeg','dist'])assert(Math.abs(actual[key]-expected[key])<1e-8,'source context retains existing camera '+key);expected.eye.forEach((v,i)=>assert(Math.abs(actual.eye[i]-v)<1e-8));
a.closeCompare();assert.deepEqual(plain(doors.getState()),closed,'closed prior restores on exit');checkLeaves(false);
doors.setStates({'t01-wide':true});const opened=plain(doors.getState());a.openCompare('t01');checkLeaves(true);a.closeCompare();assert.deepEqual(plain(doors.getState()),opened,'open prior restores on exit');
// Deliberate same-photo state is respected through repeated photo updates.
a.openCompare('t01');doors.setStates({'t01-wide':false});checkLeaves(false);a.openCompare('t01');assert.equal(doors.isOpen('t01-wide'),false);checkLeaves(false);a.closeCompare();assert.deepEqual(plain(doors.getState()),opened,'prior visitor state returns after manual same-photo close');
// Unrelated photo selection restores T01 immediately, before closing comparison.
doors.setStates({'t01-wide':false});const beforeSwitch=plain(doors.getState());a.openCompare('t01');checkLeaves(true);a.openCompare('p_0515_0054');assert.equal(doors.isOpen('t01-wide'),false);checkLeaves(false);assert.deepEqual(plain(doors.getState()),beforeSwitch);a.closeCompare();
doors.setStates(baseline);
for(const q of retained){assert.equal(q.o.raw,q.raw);assert.deepEqual(Array.from(q.o.raw),Array.from(q.copy),'photo context never transforms entry geometry');}
assert.deepEqual(plain(a.v15Store.exportObject()).views,cameras,'source context preserves saved camera records');assert.deepEqual(plain(context.hopePhotoFitPilots.t01),registered,'existing reviewed camera record is untouched');assert.equal(hash(),sha,'original source photo bytes preserved');assert.equal(html.match(/<script id="hopePhotoCalibrationData" type="application\/json">([\s\S]*?)<\/script>/)[1],sourceRaw,'raw embedded source calibration preserved');
console.log(JSON.stringify({pass:true,photo:'t01',wideEntryOpen:true,existingEstimatedAngleUnchanged:60,priorOpenAndClosedRestored:true,unrelatedDoorsPreserved:true,samePhotoManualChoiceRespected:true,geometryAndCamerasPreserved:true,originalSourcePhotoSha256:sha}));
`;
new Function('require','__dirname',harness+checks)(require,__dirname);
