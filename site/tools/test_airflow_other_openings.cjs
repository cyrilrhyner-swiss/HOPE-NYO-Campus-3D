// Check remote building controls against the real window, door and room registries.
const fs = require('node:fs');
const path = require('node:path');
const harness = fs.readFileSync(path.join(__dirname, 'test_simulation_integration_v70.cjs'), 'utf8')
  .split("const assert=require('node:assert/strict'),a=context.__audit")[0]
  .replace('timeout:30000', 'timeout:90000');

function test(context, vm, html) {
  const assert = require('node:assert/strict');
  const {document, hopeAirflowScene: scene, hopeDoorControls: doors, hopeWindowSashes: sashes} = context;
  if (!document.getElementById('hopeSunPanel')) {
    const panel = document.createElement('section');
    panel.id = 'hopeSunPanel';
    document.body.appendChild(panel);
  }
  const asset = html.match(/data-hope-src="(assets\/hope-airflow-co2[^"?]*\.js)/)[1];
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist', asset), 'utf8'), context);
  const api = context.hopeAirflowCO2;
  function switchRoom(index) {
    const select = document.getElementById('hopeAirRoom');
    select.value = String(index);
    for (const listener of select.listeners.change) listener({type:'change', target:select});
    assert.equal(scene.get().roomIndex, index);
  }

  const settings = {version:1,room:1,occupants:47,activity:'class',generation:.00118,outdoor:420,initial:420,
    duration:45,ventMode:'openings',ach:.5,windows:[false,true,false,false],doors:[false,true],
    weather:'typical',wind:'across',direction:'forward',speed:60,particles:true,cutaway:true};
  const remote = scene.roomOpenings(1);
  const remoteWindow = remote.find(q => q.kind === 'window' && q.index === 2).id;
  const remoteDoor = remote.find(q => q.kind === 'door' && q.index === 0).doorKey;
  const kitchenWindow = 'V60-KITCHEN-SIDE-WINDOW-GLASS';
  const kitchenDoor = 'kitchen-double-R';
  assert(sashes.setOpen(kitchenWindow, true));
  doors.setStates({[kitchenDoor]:true});
  assert(!api.toggleOtherObject('window', remoteWindow), 'closed session');
  assert(!scene.toggleOtherOpening('window', remoteWindow));
  assert(api.applySettings(settings));
  switchRoom(0);
  assert(api.startLesson({play:true}));

  const studySnapshot = () => JSON.stringify([api.get(), api.getLesson(), scene.get(), context.__audit.view().cam]);
  const before = studySnapshot();
  assert(!api.toggleObject('window', remoteWindow), 'direct model control is scoped to the studied room');
  assert(api.toggleOtherObject('window', remoteWindow));
  assert(api.toggleOtherObject('door', remoteDoor));
  assert(api.toggleOtherObject('window', kitchenWindow));
  assert(api.toggleOtherObject('door', kitchenDoor));
  assert(sashes.isOpen(remoteWindow) && doors.isOpen(remoteDoor));
  assert(!sashes.isOpen(kitchenWindow) && !doors.isOpen(kitchenDoor));
  assert.equal(studySnapshot(), before, 'camera, playing state, concentration, timeline and lesson remain identical');

  const activeWindow = scene.roomOpenings().find(q => q.kind === 'window').id;
  const invalid = document.getElementById('hopeAirOccupants');
  invalid.value = '';
  assert(!api.toggleObject('window', activeWindow));
  assert(!api.toggleOtherObject('window', activeWindow), 'fallback must not bypass a rejected active-room edit');
  assert(!sashes.isOpen(activeWindow));
  invalid.value = '47';
  for (const [kind,key] of [['roof', remoteWindow], ['window', remoteDoor], ['door', remoteWindow], ['door', 'unknown'], ['window', null]]) {
    assert(!api.toggleOtherObject(kind, key));
  }
  context.__audit.state.existing = false;
  assert(!api.toggleOtherObject('window', kitchenWindow));
  assert(!api.toggleOtherObject('door', kitchenDoor), 'hidden assemblies cannot receive remote edits');
  context.__audit.state.existing = true;

  switchRoom(2);
  assert(sashes.isOpen(remoteWindow) && doors.isOpen(remoteDoor));
  switchRoom(1);
  assert.deepEqual(Array.from(api.get().openings.windows), [false,true,true,false], 'existing choices are retained');
  assert.deepEqual(Array.from(api.get().openings.doors), [true,true]);
  assert(sashes.isOpen(remoteWindow) && doors.isOpen(remoteDoor));
  switchRoom(2);
  assert(sashes.isOpen(remoteWindow) && doors.isOpen(remoteDoor));
  assert(!sashes.isOpen(kitchenWindow) && !doors.isOpen(kitchenDoor));
  api.close();
  assert(!sashes.isOpen(remoteWindow) && !doors.isOpen(remoteDoor));
  assert(sashes.isOpen(kitchenWindow) && doors.isOpen(kitchenDoor), 'even previously open nonclassroom leaves are restored');
  assert(!api.toggleOtherObject('door', kitchenDoor));
  console.log('Passed campus controls outside the airflow classroom, room memory, fallback validation and session restoration.');
}

new Function('require', '__dirname', 'test', harness + '\ntest(context,vm,html);')(require, __dirname, test);
