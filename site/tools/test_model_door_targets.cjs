// Drive the real campus geometry registry without a browser or a GPU.
const fs = require('node:fs');
const path = require('node:path');
const harness = fs.readFileSync(path.join(__dirname, 'test_simulation_integration_v70.cjs'), 'utf8')
  .split("const assert=require('node:assert/strict'),a=context.__audit")[0]
  .replace('timeout:30000', 'timeout:90000');

function checkDoors(context) {
  const assert = require('node:assert/strict');
  const doors = context.hopeDoorControls;
  const {state, canRender} = context.__audit;
  context.hopePlanningOptions.setOption('B');
  doors.setAll(false);
  const keys = Object.keys(doors.getState());
  const closed = doors.getPickTargets();
  assert.equal(keys.length, 41, 'all 34 existing doors, linked entrance gate, and six proposal doors');
  assert.deepEqual(new Set(closed.map(part => part.key)), new Set(keys));
  assert(closed.every(part => canRender(part.mesh) && !part.aperture && part.mesh.v11DoorLeafState === 'closed'));
  assert.equal(doors.keyForHit(null), null);
  assert.equal(doors.keyForHit('EX-A-V21-FRONT-DOOR-0-WALL-OPEN-UNRELATED'), null);
  assert.equal(doors.toggleKey('unknown'), false);

  for (const key of keys) {
    const parts = closed.filter(part => part.key === key);
    for (const {mesh} of parts) {
      assert.equal(doors.keyForHit(mesh), key);
      assert.equal(doors.keyForHit({object: mesh.id}), key);
    }
    assert(doors.toggleKey(key));
    assert(doors.isOpen(key));
    assert.deepEqual(Object.entries(doors.getState()).filter(([, open]) => open).map(([name]) => name), [key]);
    const targets = doors.getPickTargets().filter(part => part.key === key);
    const open = targets.filter(part => !part.aperture);
    assert(open.length > 0 && open.every(part => canRender(part.mesh) && part.mesh.v11DoorLeafState === 'open'));
    const apertures = targets.filter(part => part.aperture);
    assert.deepEqual(new Set(apertures.map(part => part.mesh)), new Set(parts.map(part => part.mesh)));
    assert(apertures.every(part => part.mesh.hidden));
    assert(doors.toggleFromObject({object: open[0].mesh}));
    assert.equal(doors.isOpen(key), false);
  }

  doors.setAll(true);
  context.hopePlanningOptions.setOption('existing');
  const existing = doors.getPickTargets();
  assert.equal(new Set(existing.map(part => part.key)).size, 35);
  assert(!existing.some(part => part.key.startsWith('proposal-')));
  context.hopePlanningOptions.setOption('B');
  const construction = context.hopeConstructionTimeline;
  construction.open();
  construction.setProgress(5);
  assert(!doors.getPickTargets().some(part => part.key.startsWith('proposal-')), 'unbuilt doors have no targets');
  construction.setProgress(100);
  assert(doors.getPickTargets().some(part => part.key === 'proposal-0' && part.aperture));
  construction.close();
  state.existing = false;
  const proposed = doors.getPickTargets();
  assert.equal(new Set(proposed.map(part => part.key)).size, 6);
  assert(proposed.every(part => part.key.startsWith('proposal-')));
  state.proposed = false;
  assert.equal(doors.getPickTargets().length, 0, 'hidden buildings expose neither a leaf nor its aperture');
  console.log('41 door assemblies passed mesh identity, independent toggles, open doorway targets, and stage visibility.');
}

new Function('require', '__dirname', 'checkDoors', harness + '\ncheckDoors(context);')(require, __dirname, checkDoors);
