const assert = require('node:assert/strict');
const clarity = require('../dist/assets/hope-visual-clarity-v134.js');
const box = (left, top, width = 85, height = 30) => ({left, top, width, height, right: left + width, bottom: top + height});

// An active building wins a label collision; new drawers and header are blockers.
const labels = [
  {key: 'proposal', box: box(20, 100)},
  {key: 'blockA', box: box(35, 110)},
  {key: 'blockB', box: box(180, 100)},
  {key: 'rt02', box: box(280, 100)},
  {key: 'garden', box: box(20, 170)},
  {key: 'kitchen', box: box(180, 170)}
];
assert.deepEqual(clarity.chooseLabels(labels, [box(280, 85, 100, 80)], {selected: 'blockA', mobile: false}), ['blockA', 'blockB', 'kitchen', 'garden']);
assert.deepEqual(clarity.chooseLabels(labels, [], {selected: 'blockA', mobile: true}), ['blockA', 'blockB', 'rt02']);
assert.deepEqual(clarity.chooseLabels([...labels, {key: 'entrance', box: box(285, 165)}], [], {selected: 'blockA', mobile: true}), ['blockA', 'blockB', 'entrance']);
assert.deepEqual(clarity.chooseLabels([{key:'proposal',box:box(20,40)}], [box(0,0,400,88)], {selected:'proposal',mobile:false}), []);

// Selection tint touches only identified buildings; it cannot change the source colour.
const base = [.2, .4, .6];
const building = {id:'EX-Awall',cat:'existing',kind:'mesh',col:base};
const selected = clarity.color(building, base, 'blockA');
assert.notEqual(selected, base);
assert.deepEqual(base, [.2, .4, .6]);
assert.equal(clarity.color(building, base, 'blockA'), selected);
assert.equal(clarity.color(building, base, 'blockB'), base);
for (const mesh of [
  {id:'TD-forest-learning',cat:'landscape'},
  {id:'TD-pitch',cat:'proposed'},
  {id:'EX-A-photo',cat:'existing',v9PhotoBuffer:{}},
  {id:'EX-A-lamp',cat:'existing',hopeFixture:true},
  {id:'V14-TREES-NEAR-foliage',cat:'trees'}
]) assert.equal(clarity.color(mesh, base, 'proposal'), base);
assert.equal(clarity.color({id:'EX-A-photo',cat:'existing',v9PhotoBuffer:{}},base,'blockA'),base);
assert.equal(clarity.color({id:'EX-A-lamp',cat:'existing',hopeFixture:true},base,'blockA'),base);

// Foliage face contrast changes only at distance; no geometry or visibility fields change.
const tree = {cat:'trees',v13TreeRole:'foliage',raw:new Float32Array([1,2,3]),hidden:false};
const original = Array.from(tree.raw);
assert.equal(clarity.cpuShade(tree,.67,0,0,0,[0,0,20]),.67);
assert.equal(clarity.cpuShade(tree,1.03,0,0,0,[0,0,24]),1.03);
assert.ok(clarity.cpuShade(tree,.67,0,0,0,[0,0,80]) > .67);
assert.ok(clarity.cpuShade(tree,1.03,0,0,0,[0,0,80]) < 1.03);
const farDark = clarity.cpuShade(tree,.67,0,0,0,[0,0,80]);
const farLight = clarity.cpuShade(tree,1.03,0,0,0,[0,0,80]);
assert.ok(farLight - farDark < (1.03 - .67) * .40, 'Distant foliage retains less than 40% face contrast');
assert.ok(farLight > farDark, 'Distant foliage keeps a gentle lighting gradient');
const middleDark = clarity.cpuShade(tree,.67,0,0,0,[0,0,48]);
assert.ok(middleDark > .67 && middleDark < farDark, 'The transition remains gradual');
assert.equal(clarity.cpuShade({cat:'existing'},.67,0,0,0,[0,0,80]),.67);
assert.equal(clarity.cpuShade({cat:'trees',v13TreeRole:'wood'},.67,0,0,0,[0,0,80]),.67);
assert.deepEqual(Array.from(tree.raw),original);
assert.equal(tree.hidden,false);

// Camera presets cross ±π by the short route; position/distance are untouched by this helper.
assert.ok(Math.abs(clarity.nearestYaw(3.1,-3.1)-3.1)<.1);
assert.ok(Math.abs(clarity.nearestYaw(-3.1,3.1)+3.1)<.1);
console.log('Visual clarity: label collisions, selection isolation, distant foliage and shortest camera turn pass.');
