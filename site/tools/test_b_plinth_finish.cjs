'use strict';
const fs = require('node:fs');
const path = require('node:path');
const harness = fs.readFileSync(path.join(__dirname, 'test_simulation_integration_v70.cjs'), 'utf8')
  .split("const assert=require('node:assert/strict')")[0];

const checks = String.raw`
const assert = require('node:assert/strict');
const scene = context.__audit;
const load = name => vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist/assets', name), 'utf8'), context);
const active = id => scene.meshes.find(mesh => mesh.id === id && !mesh.hidden);
const foundation = active('EX-Bfoundation');
const before = foundation.raw.slice();
const capColor = [...foundation.col];
const doors = JSON.stringify(context.hopeDoorControls.getState());
const cameras = JSON.stringify(scene.v15Store.exportObject().views);
const signature = raw => Array.from({length: raw.length / 18}, (_, i) => raw.slice(i * 18, (i + 1) * 18).join(','));

load('hope-photo-final-block-b.js');
const report = context.hopePhotoFinalBlockB.plinth;
const [end, side] = report.meshes.map(active);
assert.equal(report.foundation, foundation.id);
assert(Math.abs(report.height - .18) < 1e-6, 'the texture uses the existing vertical extent');
assert.equal(end.raw.length, 36);
assert.equal(side.raw.length, 108);
assert.equal(foundation.raw.length, 72);
assert.deepEqual([...foundation.col], capColor, 'original cap and threshold color remains exact');
const level = (o, choose) => choose(...Array.from(o.raw).filter((_, i) => i % 6 === 1));
const approachY = level(active('EX-B-V30-END-LOW-APRON'), Math.max);
const apronY = level(active(report.apronJoin.apron), Math.max);
const priorBottom = level({raw:before}, Math.min);
assert.equal(report.apronJoin.y, apronY);
assert.equal(apronY, approachY);
assert.equal(level(end, Math.min), apronY, 'the entrance riser meets both parts of the low apron');
assert(Math.abs(priorBottom-apronY-.01)<1e-6, 'only the 10 mm opening was closed');
const expected = before.slice();
for (let i = 0; i < expected.length; i += 6) {
  if (expected[i + 5] > .9 && expected[i + 1] === priorBottom) expected[i + 1] = apronY;
}
assert.deepEqual([...signature(foundation.raw), ...signature(end.raw), ...signature(side.raw)].sort(), signature(expected).sort(), 'only the bottom vertices of the entrance face move');
for (const o of [end, side]) {
  assert(scene.canRender(o) && !o.photoOnly && !o.roof);
  assert.equal(o.v8Material, 2, 'neutral concrete fallback works before the Full-quality texture loads');
  assert(Math.max(...o.col) - Math.min(...o.col) < .03);
}

load('hope-room-surface-swatches.js');
load('hope-photo-room-materials.js');
const finish = context.HopeRoomSurfaces;
assert.equal(end.hopeRoomFinish, 44);
assert.equal(side.hopeRoomFinish, 44);
assert.equal(finish.crops[end.hopeSurfaceSwatch].source, 'p_0520_0059');
assert.equal(finish.crops[side.hopeSurfaceSwatch].source, 'p_0520_0082');
assert.equal(foundation.hopeRoomFinish, undefined);
const uploads = [];
const gl = {createTexture: () => ({}), bindTexture(){}, texParameteri(){}, generateMipmap(){}, texImage2D(...args){uploads.push(args);}};
assert.notEqual(finish.texture(gl, end), finish.texture(gl, side), 'separate photograph swatches reach WebGL');
assert.deepEqual(uploads.map(upload => upload.slice(3, 5)), [[512, 32], [512, 32]]);
for (const upload of uploads) {
  assert(upload[8].some(value => value < 70) && upload[8].some(value => value > 145), 'dark paint remnants and pale concrete are present');
}
const face = Array(18).fill(.2);
face[7] = end;face[8] = 0;face[9] = 0;face[10] = 1;
const sample = finish.cpu(face, {inverseVP:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}, 1200, 800);
assert.equal(sample.periodU, end.hopeRoomRepeat[0]);
assert.equal(sample.periodV, end.hopeRoomRepeat[1]);
assert(sample.data.some(value => value < .6), 'Canvas also gets the sampled contrast');
assert.equal(JSON.stringify(context.hopeDoorControls.getState()), doors);
assert.equal(JSON.stringify(scene.v15Store.exportObject().views), cameras);

console.log('PASS: the Block B office-end plinth meets the low apron, with the photograph finishes in Fast and Full.');
`;

new Function('require', '__dirname', 'process', harness + checks)(require, __dirname, process);
