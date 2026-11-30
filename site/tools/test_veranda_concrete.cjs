// Exercise the live mesh installers before and after the lazy quality materials load.
const fs = require('node:fs'), path = require('node:path');
const harness = fs.readFileSync(path.join(__dirname, 'test_simulation_integration_v70.cjs'), 'utf8')
 .split("const assert=require('node:assert/strict')")[0]
 .replace('window.__audit={meshes', 'window.__audit={setQuality:q=>{renderQuality=q;},meshes');
const checks = String.raw`
const assert = require('node:assert/strict'), a = context.__audit;
const load = file => vm.runInContext(fs.readFileSync(path.join(__dirname, '../dist/assets', file), 'utf8'), context);
for (const file of ['hope-photo-exterior-bands.js','hope-photo-a-veranda-repair.js',
 'hope-photo-passage-ground.js','hope-photo-a-veranda-landing.js','hope-photo-b-veranda.js',
 'hope-photo-final-block-a.js','hope-photo-final-block-b.js']) load(file);

const before = a.meshes.map(o => [o, o.raw, JSON.stringify(o.col), o.hidden]);
const find = id => a.meshes.find(o => o.id === id && !o.hidden);
const office = find('EX-A-V11-TEACHERROOM-PORCH-FLOOR');
const veranda = find('EX-B-PHOTO-VERANDA-FLOOR');
const tread = find('EX-B-PHOTO-VERANDA-GARDEN-TREAD');
const entry = find('EX-B-OFFICE-ENTRY-RAMP');
const rear = find('V12-A-OPPOSITE-CONCRETE-WALK');
const cameras = JSON.stringify(a.v15Store.exportObject().views);
load('hope-photo-veranda-concrete.js');
const {surfaces, wear} = context.hopeVerandaConcrete;
assert(!context.HopeClassroomExteriorFinishes, 'Fast can install finishes before textures are requested');
for (const o of [office, veranda, tread, rear]) {
 assert(surfaces.includes(o.id) && o.hopeExteriorFinish === 2);
}
for (const i of [0, 1, 2]) assert(surfaces.includes('V12-A-DOOR-THRESHOLD-LANDING-' + i));
assert(surfaces.includes('HOPE-PHOTO-A-VERANDA-END-TREAD'));
assert(rear.col[0] < find('V12-A-DOOR-THRESHOLD-LANDING-0').col[0]);
assert(tread.col[0] / tread.col[2] > veranda.col[0] / veranda.col[2], 'the soil-facing tread has a warmer tint');
for (const [o, raw, col, hidden] of before) {
 assert.equal(o.raw, raw, 'surface finishes do not change any original triangle');
 assert.equal(o.hidden, hidden);
 if (!surfaces.includes(o.id)) assert.equal(JSON.stringify(o.col), col, 'unrelated objects keep their colour');
}

const verts = raw => Array.from({length: raw.length / 6}, (_, i) => raw.slice(i * 6, i * 6 + 3));
const base = verts(office.raw);
const min = axis => Math.min(...base.map(p => p[axis]));
const max = axis => Math.max(...base.map(p => p[axis]));
assert.equal(wear.length, 2);
for (const id of wear) {
 const o = find(id);
 assert(o.alpha > 0 && o.alpha < .5 && a.canRender(o));
 assert(verts(o.raw).every(([x, y, z]) => x > min(0) && x < max(0) && z > min(2) && z < max(2) &&
  Math.abs(y - max(1) - .0015) < 1e-6), 'the wear sits on the original office slab');
 a.state.xray = true;
 assert(!a.canRender(o));
 a.state.xray = false;
 a.state.existing = false;
 assert(!a.canRender(o));
 a.state.existing = true;
}
load('hope-photo-veranda-concrete.js');
const corner = context.hopeVerandaConcrete.cornerDetails.map(find);
assert.equal(corner.length, 2);
assert.equal(a.meshes.filter(o => o.hopeConcreteWear).length, wear.length + corner.length, 'reloading adds no duplicate faces');
const [seam, riserWear] = corner;
const landing = context.hopePhotoAVerandaLanding, [outer, end] = landing.landing;
const endTread = context.hopePhotoPassageGround.surfaces.find(o => o.id === 'HOPE-PHOTO-A-VERANDA-END-TREAD');
const inner = endTread.polygon[0], dx = inner[0] - outer[0], dz = inner[1] - outer[1], line = Math.hypot(dx, dz);
for (const [x, y, z] of verts(seam.raw)) {
 const along = ((x-outer[0])*dx + (z-outer[1])*dz)/line;
 const away = Math.abs((z-outer[1])*dx - (x-outer[0])*dz)/line;
 assert(along > 0 && along < line && away < .00401, '8 mm seam stays between the two physical corners');
 assert(Math.abs(y - landing.level - .0015) < 1e-6 && x > outer[0] && x < end[0]);
}
for (const [x, y, z] of verts(riserWear.raw)) {
 assert(x > outer[0] && x < end[0] && y > endTread.bottom && y < endTread.top);
 assert(Math.abs(z - outer[1] + .0015) < 1e-6, 'mottling confined to the outward vertical face');
}
for (const q of ['low', 'high']) {
 a.setQuality(q);
 assert(corner.every(a.canRender), 'corner finish visible in ' + q);
 a.state.xray = true;
 assert(corner.every(o => !a.canRender(o)));
 a.state.xray = false;
 a.state.existing = false;
 assert(corner.every(o => !a.canRender(o)));
 a.state.existing = true;
}
const fast = surfaces.map(id => JSON.stringify(find(id).col));
const originalImage = context.Image, create = context.document.createElement;
context.Image = class { set src(value) { this.url = value; this.onload?.(); } };
context.document.createElement = tag => {
 const el = create(tag);
 if (tag === 'canvas') el.getContext = () => ({
  drawImage(){}, getImageData: () => ({data: new Uint8Array(el.width * el.height * 4).fill(164)})
 });
 return el;
};
load('hope-photo-classroom-finishes.js');
load('hope-photo-measured-materials.js');
context.Image = originalImage;
context.document.createElement = create;
const full = context.HopeClassroomExteriorFinishes;
assert(full.report.decoded.includes('nurseryConcrete') && full.report.decoded.includes('primaryConcrete'));
const gl = {
 createTexture: () => ({}), bindTexture(){}, pixelStorei(){}, texParameteri(){}, generateMipmap(){},
 getExtension(){}, texImage2D(...args){ this.image = args.at(-1); }
};
const modelTile = o => full.texture(gl, o.hopeExteriorFinish, o.hopeVerandaConcrete);
const nurseryTile = modelTile(office), nurseryImage = gl.image.url;
const primaryTile = modelTile(veranda), primaryImage = gl.image.url;
assert.notEqual(nurseryImage, primaryImage, 'each classroom block uses its own original photograph');
assert.notEqual(nurseryTile, primaryTile);
assert.equal(modelTile(rear), nurseryTile);
assert.equal(modelTile(tread), primaryTile);
for (const o of [office, veranda, tread, rear]) {
 const f = [0,0,0,0,0,0,0,o,0,1,0,0,0,0,0,1,1,1];
 const inverseVP = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 const surface = full.cpuSurface(f, {inverseVP, materialTextures:true}, 1200, 900);
 assert(surface.rgb && surface.tw === 128 && surface.th === 64);
 assert.equal(full.cpuSurface(f, {inverseVP, materialTextures:false}, 1200, 900), null);
}
assert.equal(entry.hopeMeasuredSurface.tile.key, 'primaryEntryConcrete');
assert.equal(JSON.stringify(a.v15Store.exportObject().views), cameras);
assert.deepEqual(surfaces.map(id => JSON.stringify(find(id).col)), fast);
console.log('Fast/Full concrete palettes, two original-photo textures, office wear placement, visibility and original walk geometry passed.');
`;
new Function('require', '__dirname', 'process', harness + checks)(require, __dirname, process);
