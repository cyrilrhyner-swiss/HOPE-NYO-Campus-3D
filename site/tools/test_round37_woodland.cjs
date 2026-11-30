// Exercise the suggested cameras against the current fence and woodland edge.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {project} = require('../dist/assets/hope-photo-camera-fit.js');
const harness = fs.readFileSync(path.join(__dirname, 'test_simulation_integration_v70.cjs'), 'utf8');
const prefix = harness.split("const assert=require('node:assert/strict'),a=context.__audit")[0];
const model = new Function('require', '__dirname', 'process', prefix + '\nreturn context;')(require, __dirname, process);
const assets = path.join(__dirname, '../dist/assets');
const load = name => vm.runInContext(fs.readFileSync(path.join(assets, name), 'utf8'), model);
load('hope-photo-camera-fit.js');
load('hope-photo-fit-pilots.js');
const keys = ['p_0515_0047', 'p_0515_0075'];
const before = keys.map(key => model.hopePhotoFitPilots[key].candidatePose);
load('hope-photo-final-camera.js');
load('hope-photo-camera-reviewed.js');
const after = keys.map(key => {
  model.__audit.openCompare(key);
  assert.equal(model.hopePhotoFitPilots[key].provisional, true);
  return model.hopeCameraFitBridge.state().pose;
});
const mesh = id => model.__audit.meshes.find(m => m.id === id && !m.hidden).raw;
function pixel(pose, world, width, height) {
  const point = project(world, pose, width / height, false);
  assert(point, 'landmark is in front of the camera');
  return [point.u * width, point.v * height];
}

// The right-hand cap and the middle root are visible. The closer post's foot
// falls below the frame. The model has no surveyed correspondence for the bay.
const posts = mesh('HOPE-BOUNDARY-FENCE-BOUNDARY-0a-POSTS');
function postPoint(post, top) {
  const corners = [];
  for (let i = post * 216; i < (post + 1) * 216; i += 6) {
    const [x, y, z] = posts.slice(i, i + 3);
    if (top ? y > 1 : y < 0) corners.push([x, y, z]);
  }
  assert(corners.length);
  return [0, 1, 2].map(axis => {
    const values = corners.map(vertex => vertex[axis]);
    return axis === 1 && !top ? 0 : (Math.min(...values) + Math.max(...values)) / 2;
  });
}
const fenceControls = [
  [postPoint(5, true), [1077, 319]],
  [postPoint(6, false), [916, 468]],
  [postPoint(7, true), [849, 327]]
];
function fenceErrors(pose) {
  return fenceControls.map(([world, [x, y]]) => {
    const [u, v] = pixel(pose, world, 1100, 508);
    return Math.hypot(u - x, v - y);
  });
}
const oldFence = fenceErrors(before[0]), newFence = fenceErrors(after[0]);
assert(newFence.every((error, i) => error < 9 && error < oldFence[i] / 3));
assert(pixel(after[0], postPoint(5, false), 1100, 508)[1] > 508);

// WA0075 tilt was chosen at three other x coordinates. These three sections
// of the transition from leaf litter to sunlit earth were held out.
const earth = mesh('HOPE-GROUND-WOODLAND-EXPOSED-EARTH');
const edgeByZ = new Map();
for (let i = 0; i < earth.length; i += 6) {
  const [x, y, z] = earth.slice(i, i + 3);
  if (!edgeByZ.has(z) || x > edgeByZ.get(z)[0]) edgeByZ.set(z, [x, y, z]);
}
const edge = [...edgeByZ.values()].sort((a, b) => a[2] - b[2]);
const samples = [[186, 486], [412, 471], [717, 445]];
function marginErrors(pose) {
  const projected = edge.map(point => pixel(pose, point, 827, 620));
  return samples.map(([u, observedY]) => {
    const i = projected.findIndex(point => point[0] >= u);
    assert(i > 0, 'sample falls on the woodland margin');
    const [x0,y0] = projected[i - 1], [x1,y1] = projected[i];
    return Math.abs(y0 + (u - x0) * (y1 - y0) / (x1 - x0) - observedY);
  });
}
const oldMargin = marginErrors(before[1]), newMargin = marginErrors(after[1]);
assert(newMargin.every((error, i) => error < 12 && error < oldMargin[i] / 3));
for (const field of ['eye', 'yaw', 'rollDeg', 'fovDeg']) {
  assert.equal(JSON.stringify(before[1][field]), JSON.stringify(after[1][field]));
}
console.log('WA0047 post distances (1100 px wide)', oldFence.map(Math.round), newFence.map(Math.round));
console.log('WA0075 held-out margin distances (827 px wide)', oldMargin.map(Math.round), newMargin.map(Math.round));
