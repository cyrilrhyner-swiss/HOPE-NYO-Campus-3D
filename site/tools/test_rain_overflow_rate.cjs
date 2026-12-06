'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../dist/index.html'), 'utf8');
const source = html.match(/<script id="rainwater-model">([\s\S]*?)<\/script>/)[1];
const context = {window: {}};
vm.runInNewContext(source, context);
const model = context.window.HopeRainModel;
let dischargeMarkers = 0;
model.init({
  meshes: [],
  wake() {},
  pushRuntimeMesh(id, cat, col, alpha, raw) { return {id, cat, col, alpha, raw}; },
  v17TubeRaw(points, radius, sides) {
    if (radius === .025 && sides === 5) dischargeMarkers++;
    return points.flatMap(point => [...point, 0, 1, 0]);
  }
});
model.setVariant('A');
model.setVisible(true);
model.setAnimating(true);
model.configureStorage({
  capacities: {RT01: 100000, RT02: 100, RT03: 100000},
  initial: {RT02: 100}, dailyByTank: {RT02: 24000}, hours: 1
});
model.setRainAmount(20);

function at(progress) {
  model.setProgress(progress);
  dischargeMarkers = 0;
  model.tick(progress * 18000);
  return model.storageResult('RT02', 20, progress);
}

assert.equal(at(0).overflowRate, 0);
assert.equal(dischargeMarkers, 0);
const steady = at(.5);
assert.equal(steady.stored, steady.capacity);
assert(steady.overflowRate > 0);
assert.equal(dischargeMarkers, 3, 'a full tank is discharging during net inflow');
const next = model.storageResult('RT02', 20, .50001);
const excessPerHour = (next.excess - steady.excess) / .00001;
assert(Math.abs(excessPerHour - steady.overflowRate) < .001);
const late = at(.99);
assert(late.excess > 0 && late.stored < late.capacity, 'prior overflow followed by drawdown');
assert.equal(late.overflowRate, 0);
assert.equal(dischargeMarkers, 0, 'earlier overflow cannot keep the outlet running');
assert.equal(at(1).overflowRate, 0);
model.configureStorage({runoff: 0, dailyByTank: {RT02: 0}});
assert.equal(at(.5).overflowRate, 0);
assert.equal(dischargeMarkers, 0);
console.log('PASS: storm overflow follows instantaneous water balance in the model and rendered outlet.');
