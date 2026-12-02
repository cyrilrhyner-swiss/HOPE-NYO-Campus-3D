// Verify the guided pupil journey against the published model geometry.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const harness = fs.readFileSync(path.join(__dirname, 'test_simulation_integration_v70.cjs'), 'utf8')
 .split("const assert=require('node:assert/strict'),a=context.__audit")[0]
 .replace('window.__audit={meshes', 'window.__audit={meshes,cameraMatrix,screenPoint,v8Bounds,positionLabels');

new Function('require', '__dirname', 'process', harness + String.raw`
const assert = require('node:assert/strict');
// Production defers these repairs until after the inline model. Their replacement
// meshes preserve roof ownership but use different IDs from the original roofs.
for (const asset of [
 'hope-photo-teacher-repair.js', 'hope-photo-a-veranda-repair.js', 'hope-photo-roof-details.js',
 'hope-photo-classroom-eaves.js', 'hope-photo-b-veranda.js', 'hope-photo-garden-path.js',
 'hope-photo-final-landscape.js'
]) {
 vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist/assets', asset), 'utf8'), context);
}
context.dispatchEvent({type:'DOMContentLoaded'});
const model = context.__audit;
const interior = new Map(context.hopeClassrooms.getRoomUses().map(room => [room.room, room.bounds]));
const tour = context.hopeSchoolTourScene;
const construction = context.hopeConstructionIntroScene;
const timeline = context.hopeConstructionTimeline;
const canvas = ids.get('view');
const snapshot = () => JSON.parse(JSON.stringify(tour.capture()));
const camera = () => {
 const {cam, fov, roll, nav} = snapshot().scene;
 return {cam, fov, roll, nav};
};
const visible = match => Array.from(model.meshes).filter(mesh => match(mesh) && model.canRender(mesh));
const roof = block => visible(mesh => mesh.roof && mesh.cat === 'existing' &&
 (mesh.v14Building === block || mesh.id.startsWith('EX-' + block)));
const roofStructures = block => roof(block).filter(mesh => /veranda_roof|VERANDA-SHEET|ROOF-STEEL|EXPOSED-STEEL/.test(mesh.id)).map(mesh => mesh.id);
const proposal = () => visible(mesh => mesh.v33PlanVariant === 'B');
const focus = () => visible(mesh => mesh.hopeSchoolJourneyFocus);
const featureLabels = () => ids.get('hopeSchoolTourFeatureLabels');
const openings = () => visible(mesh => mesh.id.startsWith('HOPE-TOUR-OPENING-'));
const temporary = () => visible(mesh => mesh.hopeTourOutline || mesh.hopeSchoolJourneyFocus ||
 mesh.hopeConstructionTemporary || mesh.id.startsWith('HOPE-TOUR-OPENING-'));
const proposalData = context.hopeR28Proposal.getData();
const pupilGrades = [
 ['nursery1', 'A', 'nursery_baby'], ['nursery2', 'A', 'nursery_middle'], ['nursery3', 'A', 'nursery_top'],
 ['primary1', 'B', 'P1'], ['primary2', 'B', 'P2'], ['primary3', 'B', 'P3']
];
const original = snapshot();
function inFrame(point, description) {
 const projected = model.screenPoint(point);
 assert(projected && projected.x >= 0 && projected.x <= canvas.clientWidth &&
  projected.y >= 0 && projected.y <= canvas.clientHeight, description);
 return projected;
}
function checkHighlights(id, count, labels) {
 const markers = focus();
 assert.deepEqual(markers.map(mesh => mesh.id), Array.from({length:count}, (_, i) => 'HOPE-SCHOOL-TOUR-FOCUS-' + id + '-' + i));
 model.cameraMatrix();
 for (const marker of markers) {
  const {min, max} = model.v8Bounds(marker);
  inFrame(Array.from(min, (value, index) => (value + max[index]) / 2), marker.id + ' is visible in the group view');
 }
 model.positionLabels();
 assert.equal(featureLabels().getAttribute('aria-hidden'), 'true', 'the matching caption supplies accessible names');
 assert.deepEqual(featureLabels().children.filter(node => !node.hidden).map(node => node.textContent), labels);
}
function checkFacilityMesh(id) {
 const mesh = visible(o => o.id === id)[0];
 assert(mesh, id + ' is visible on the existing campus');
 const {min, max} = model.v8Bounds(mesh);
 for (const x of [min[0], max[0]]) for (const z of [min[2], max[2]]) {
  inFrame([x, max[1], z], id + ' fits in the tour view');
 }
}
function checkFacilities() {
 tour.show('facilities', {cut:true});
 checkHighlights('facilities', 5, ['Gardens', 'Garden toilets', 'Former kitchen / storage', 'Main toilets', 'School kitchen']);
 for (const id of ['EX-toilet-garden-V11-SHED-ROOF-TOP', 'R28-STORAGE-ROOF', 'R28-T01-ROOF', 'R28-KITCHEN-ROOF',
  'HOPE-PHOTO-GARDEN-PATH-NEAR-CURVE', 'HOPE-PHOTO-GARDEN-PATH-BROAD-BEND',
  'HOPE-PHOTO-GARDEN-PATH-FAR-END']) checkFacilityMesh(id);
 assert.equal(proposal().length, 0, 'step 4 stays on the existing campus');
}

for (const key of ['gardenToilet', 'storage']) {
 const photo = context.hopeSchoolTourPhoto(key);
 assert(photo?.alt && photo.caption && fs.existsSync(path.join(__dirname, '../dist', photo.src)), key + ' uses an available original photo');
}

for (const [width, height] of [[320, 356], [390, 480], [850, 600]]) {
 canvas.clientWidth = width;
 canvas.clientHeight = height;
 tour.begin();
 tour.proposal(false);
 tour.show('campus', {cut:true});
 const overview = camera();
 const structures = Object.fromEntries(['A', 'B'].map(block => [block, roofStructures(block)]));
 assert(structures.A.includes('HOPE-PHOTO-A-VERANDA-SHEET'), 'the actual photo-derived canopy loads before the tour');
 for (const block of ['A', 'B']) {
  assert(structures[block].some(id => id.startsWith('HOPE-PHOTO-') && id.endsWith('-JOINED')),
   'the actual photo-derived metal frame loads for Block ' + block);
 }
 let lastGradeZ;
 for (const [grade, block, room] of pupilGrades) {
  tour.show(grade, {cut:true});
  model.cameraMatrix();
  assert.equal(roof(block).length, 0, 'only the active teaching block opens at ' + grade);
  const otherBlock = block === 'A' ? 'B' : 'A';
  assert.deepEqual(roofStructures(otherBlock), structures[otherBlock], 'other block keeps its canopy and trusses at ' + grade);
  assert.deepEqual(focus().map(mesh => mesh.hopeSchoolJourneyFocus), [grade]);
  const [x0, z0, x1, z1] = interior.get(room);
  const centerZ = (z0 + z1) / 2;
  const target = camera().cam.t;
  assert(Math.abs(target[0] - (x0 + x1) / 2) < 1 && Math.abs(target[2] - centerZ) < 1,
   'the camera focuses on ' + grade + ' rather than the entire building');
  const corners = [];
  for (const x of [x0, x1]) for (const z of [z0, z1]) {
   corners.push(inFrame([x, 0, z], 'room corners fit ' + grade + ' at ' + width + '×' + height));
  }
  const xs = corners.map(p => p.x), ys = corners.map(p => p.y);
  assert(Math.max((Math.max(...xs) - Math.min(...xs)) / width, (Math.max(...ys) - Math.min(...ys)) / height) > .47,
   'the active classroom takes up a substantial part of the view');
  if (!grade.endsWith('1')) assert(centerZ > lastGradeZ, 'the path advances to the next room');
  lastGradeZ = centerZ;
 }
 checkFacilities();
 assert(roof('A').length > 0 && roof('B').length > 0, 'both school roofs return before facilities');
 for (const block of ['A', 'B']) assert.deepEqual(roofStructures(block), structures[block], 'all roof structures return');

 tour.show('infrastructure', {cut:true});
 const samePicture = camera();
 assert.notDeepEqual(samePicture.cam, overview.cam, 'resources use a different overview');
 checkHighlights('infrastructure', 4, ['Solar panels', 'Rainwater tanks']);
 model.cameraMatrix();
 for (const bounds of [proposalData.roof, proposalData.veranda]) {
  for (const x of [bounds[0], bounds[2]]) for (const z of [bounds[1], bounds[3]]) {
   inFrame([x, context.hopeR28Proposal.roofHeightAt(z), z], 'new building fits in the matched overview');
  }
 }
 assert.equal(proposal().length, 0, 'existing campus precedes the reveal');

 const normalTimeline = timeline.get();
 assert(tour.reveal(0));
 assert.equal(construction.get().progress, 0);
 assert.equal(proposal().length, 0);
 assert.equal(focus().length, 0, 'resource highlights clear before construction starts');
 assert(featureLabels().hidden, 'resource labels clear before construction starts');
 assert(tour.reveal(.41));
 const wall = model.meshes.find(mesh => mesh.id === 'V33-PLAN-B-R28-WALL-0');
 assert(visible(mesh => mesh === wall).length);
 assert(timeline.getCutHeight(wall) > 0, 'the reveal uses the real rising-wall geometry');
 assert(!proposal().some(mesh => mesh.roof), 'roof arrives later in the build');
 assert.deepEqual(camera(), samePicture, 'the camera stays identical during the reveal');
 assert(tour.reveal(1));
 assert(!construction.get().active);
 assert(proposal().some(mesh => mesh.roof));
 assert.deepEqual(camera(), samePicture, 'the camera stays identical after the reveal');
 assert.equal(timeline.get().open, false, 'the standalone simulation controls stay closed');
 assert.equal(timeline.get().progress, normalTimeline.progress);

 tour.show('newClassrooms', {cut:true});
 assert(proposal().length > 0 && !proposal().some(mesh => mesh.roof));
 assert(roof('A').length > 0 && roof('B').length > 0);
 model.cameraMatrix();
 for (const [x0, z0, x1, z1] of proposalData.rooms) {
  for (const x of [x0, x1]) for (const z of [z0, z1]) inFrame([x, 0, z], 'all three proposed rooms still fit the closer view');
 }
 const overviewDistance = camera().cam.dist;
 tour.show('designLearning', {cut:true});
 assert(camera().cam.dist < overviewDistance && !proposal().some(mesh => mesh.roof));
 checkHighlights('designLearning', 0, ['Teaching wall']);
 tour.show('designOpenings', {cut:true});
 const apertures = context.hopeAirflowScene.roomOpenings(1);
 assert.equal(apertures.filter(opening => opening.kind === 'door').length, 2);
 assert.equal(apertures.filter(opening => opening.kind === 'window').length, 4);
 assert.deepEqual(openings().map(mesh => mesh.id), Array.from(apertures, row => 'HOPE-TOUR-OPENING-' + row.id));
 model.cameraMatrix();
 for (const opening of apertures) {
  const {lo, hi, bottom, top, plane} = opening.aperture;
  const center = (lo + hi) / 2;
  const midHeight = (bottom + top) / 2;
  inFrame(opening.axis === 'z' ? [center, midHeight, plane] : [plane, midHeight, center], 'door and window highlights fit');
 }
 tour.show('designServices', {cut:true});
 assert(proposal().some(mesh => mesh.roof));
 assert.equal(openings().length, 0);
 checkHighlights('designServices', 3, ['Rooflights', 'Covered veranda']);
 const servicesDistance = camera().cam.dist;
 const roofCovers = ['R28-ROOF', 'R28-VERANDA-CANOPY'].map(id => 'V33-PLAN-B-' + id);
 assert.equal(proposal().filter(mesh => roofCovers.includes(mesh.id)).length, 2);
 tour.show('designDetails', {cut:true});
 assert(camera().cam.dist < servicesDistance, 'construction details have a tighter focus on the middle classroom');
 assert.equal(proposal().filter(mesh => roofCovers.includes(mesh.id)).length, 0, 'the opaque panels open for the detail beat');
 for (const id of ['R37-EXPOSED-ROOF-STEEL', 'R28-ROOFLIGHT', 'R37-CANDIDATE-EXTINGUISHER-12KG-1']) {
  assert(proposal().some(mesh => mesh.id === 'V33-PLAN-B-' + id), id + ' comes from visible proposal geometry');
 }
 assert(roof('A').length > 0 && roof('B').length > 0, 'construction details leave both existing roofs intact');
 checkHighlights('designDetails', 4, ['Steel trusses', 'Daylight sheets', 'Pendant lights', 'Fire extinguisher']);
 assert.equal(context.hopeProposalExtinguishers.count, 3, 'one candidate extinguisher per veranda door');
 assert.equal(proposal().filter(mesh => mesh.id.startsWith('HOPE-LAMP-N2-') && mesh.hopeFixture).length,
  context.hopeLightingDesign.generalPerNewClassroom, 'the four proposed light assemblies come from the active lighting model');
 const daylightMarker = focus().find(mesh => mesh.id === 'HOPE-SCHOOL-TOUR-FOCUS-designDetails-1');
 for (let i = 0; i < daylightMarker.raw.length; i += 6) {
  const sheetHeight = context.hopeR28Proposal.roofHeightAt(daylightMarker.raw[i + 2]);
  assert(Math.abs(daylightMarker.raw[i + 1] - sheetHeight) < .13, 'the outline follows the slope of the actual daylight sheet');
 }
 for (const marker of focus()) {
  const {min, max} = model.v8Bounds(marker);
  for (const x of [min[0], max[0]]) for (const z of [min[2], max[2]]) inFrame([x, max[1], z], marker.id + ' fits the close camera');
 }
 tour.show('newClassrooms', {cut:true, demo:'airflow'});
 assert.equal(proposal().filter(mesh => roofCovers.includes(mesh.id)).length, 2, 'the airflow preview starts with both opaque panels restored for its own fade');
 assert.equal(focus().length, 0, 'detail highlights clear before the airflow demo');
 assert(featureLabels().hidden);
 tour.show('simRain', {cut:true,demo:'rain'});
 model.cameraMatrix();
 inFrame(context.hopePhotoCorrectionScene.entities.rt01.pos, 'the rain camera includes the near tank');
 tour.restore(original);
 assert.deepEqual(snapshot(), original, 'Exit restores the whole original scene');
 assert.equal(temporary().length, 0);
 assert(featureLabels().hidden, 'Exit clears the group labels');
}

canvas.clientWidth = 320;
canvas.clientHeight = 224;
tour.begin();
tour.proposal(false);
checkFacilities();
tour.restore(original);

tour.begin();
tour.proposal(false);
tour.show('infrastructure', {cut:true});
const exploreCamera = camera();
assert(tour.reveal(.41));
tour.leave();
assert(!construction.get().active && proposal().some(mesh => mesh.roof));
assert.deepEqual(camera(), exploreCamera, 'Explore during the reveal keeps the view and shows a completed building');
assert.equal(temporary().length, 0);
assert(featureLabels().hidden, 'Explore clears the group labels');
tour.restore(original);

tour.begin();
tour.proposal(false);
tour.show('infrastructure', {cut:true});
assert(tour.reveal(.41));
tour.restore(original);
assert.equal(temporary().length, 0);
assert(!construction.get().active);
assert.deepEqual(snapshot(), original, 'Exit can interrupt the build without leaking model state');

console.log('PASS classroom cutaways, facilities and infrastructure, same-view reveal, construction detail framing, and clean Exit and Explore.');
`)(require, __dirname, process);
