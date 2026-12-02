// Existing T01 and T02 exterior refinements from the May and October photos.
(function (root) {
 'use strict';
 const scene = root.hopePhotoCorrectionScene;
 if (!scene || root.hopePhotoFinalToilets) return;

 const part = id => scene.meshes.find(mesh => mesh.id === id && !mesh.hidden && mesh.raw?.length);
 const entry = part('R28-T01-PHOTO-WIDE-LINTEL-PASS12');
 const entryLeft = part('R28-T01-V45-WIDE-ENTRY-LEFT-PIER');
 const entryRight = part('R28-T01-WALL-D79-PASS12');
 const end = part('R28-T01-WALL-D75');
 const recess = part('R28-T01-WALL-D74');
 const regular = part('R28-T01-PHOTO-DOOR-LINTEL-1');
 const foundation = part('EX-toilet-gardenfoundation');
 const ramp = part('EX-toilet-garden-V22-SHORT-END-DOOR-THIN-APPROACH');
 if (![entry, entryLeft, entryRight, end, recess, regular, foundation, ramp].every(Boolean)) return;

 function bounds(mesh) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < mesh.raw.length; i += 6) {
   for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], mesh.raw[i + axis]);
    max[axis] = Math.max(max[axis], mesh.raw[i + axis]);
   }
  }
  return {min, max};
 }

 const ids = [];
 function add(id, color, material, raw, category = 'details') {
  const mesh = scene.pushRuntimeMesh('HOPE-PHOTO-' + id, category, color, 1, raw, false, false);
  mesh.v8Material = material;
  mesh.hopePhotoToiletFinish = true;
  ids.push(mesh.id);
  return mesh;
 }

 function vertical(raw, axis, plane, lo, hi, y0, y1, sign) {
  const point = axis === 'z' ? (u, y) => [u, y, plane] : (u, y) => [plane, y, u];
  const face = [point(lo, y0), point(hi, y0), point(hi, y1), point(lo, y1)];
  const normal = axis === 'z' ? [0, 0, sign] : [sign, 0, 0];
  if ((axis === 'z' ? sign < 0 : sign > 0)) face.reverse();
  scene.addQuad(raw, ...face, normal);
 }

 // Continuous painted bands are surface finishes. They sit on the current
 // facade, including the widened cubicle reveal and its outer side return.
 const step = .004;
 const wide = bounds(entry);
 const left = bounds(entryLeft);
 const right = bounds(entryRight);
 const outer = bounds(end);
 const inner = bounds(recess);
 const row = bounds(regular);
 const wideFace = wide.min[2] - step;
 const rowFace = row.min[2] - step;
 const painted = [];
 vertical(painted, 'z', wideFace, left.min[0], right.max[0], wide.min[1], wide.max[1], -1);
 vertical(painted, 'x', outer.max[0] + step, outer.min[2], outer.min[2] + .47,
  wide.min[1], wide.max[1], 1);
 vertical(painted, 'z', rowFace, inner.max[0], left.min[0], row.min[1], row.max[1], -1);
 vertical(painted, 'x', inner.max[0] + step, wide.min[2], row.min[2], .22, outer.max[1], 1);
 add('T01-PORCH-AND-LINTEL-MINT', '#91b99c', 2, painted);

 const plinth01 = [];
 vertical(plinth01, 'x', outer.max[0] + step, outer.min[2], outer.max[2], .004, .22, 1);
 vertical(plinth01, 'z', right.min[2] - step, right.min[0], right.max[0], .004, .22, -1);
 add('T01-DARK-PLINTH-RETURN', '#30382f', 21, plinth01);

 // Small mesh lettering remains visible in both renderers and offline.
 // Block glyphs reproduce the legible May inscriptions at a modelled scale.
 const letters = {
  A:['01110','10001','10001','11111','10001','10001','10001'],
  B:['11110','10001','10001','11110','10001','10001','11110'],
  C:['01111','10000','10000','10000','10000','10000','01111'],
  D:['11110','10001','10001','10001','10001','10001','11110'],
  E:['11111','10000','10000','11110','10000','10000','11111'],
  G:['01111','10000','10000','10111','10001','10001','01111'],
  H:['10001','10001','10001','11111','10001','10001','10001'],
  I:['111','010','010','010','010','010','111'],
  K:['10001','10010','10100','11000','10100','10010','10001'],
  N:['10001','11001','11001','10101','10011','10011','10001'],
  O:['01110','10001','10001','10001','10001','10001','01110'],
  P:['11110','10001','10001','11110','10000','10000','10000'],
  R:['11110','10001','10001','11110','10100','10010','10001'],
  U:['10001','10001','10001','10001','10001','10001','01110'],
  W:['10001','10001','10001','10101','10101','10101','01010'],
  '(' :['001','010','100','100','100','010','001'],
  ')' :['100','010','001','001','001','010','100']
 };

 function lettering(raw, message, center, bottom, height, z) {
  const glyphs = Array.from(message, c => letters[c]);
  const cell = height / 7;
  const width = glyphs.reduce((total, glyph) => total + glyph[0].length + 1, -1);
  let x = center - (width * cell) / 2;
  for (const glyph of glyphs) {
   glyph.forEach((pixels, i) => {
    let start = -1;
    for (let j = 0; j <= pixels.length; j++) {
     if (pixels[j] === '1') {
      if (start < 0) start = j;
      continue;
     }
     if (start < 0) continue;
     const y = bottom + (6 - i) * cell;
     vertical(raw, 'z', z, x + start * cell, x + j * cell, y, y + cell, -1);
     start = -1;
    }
   });
   x += (glyph[0].length + 1) * cell;
  }
 }
 const lettersRaw = [];
 const center = (wide.min[0] + wide.max[0]) / 2;
 lettering(lettersRaw, 'UBWIHERERO', center, wide.min[1] + .078, .062, wideFace - step);
 lettering(lettersRaw, '(HANDICAP)', center, wide.min[1] + .019, .041, wideFace - step);
 lettering(lettersRaw, '(ABAKOBWA)', 35.53, row.min[1] + .050, .051, rowFace - step);
 lettering(lettersRaw, 'UBWIHERERO', 37.24, row.min[1] + .044, .065, rowFace - step);
 lettering(lettersRaw, '(ABAHUNGU)', 38.91, row.min[1] + .050, .051, rowFace - step);
 add('T01-PAINTED-LINTEL-LETTERING', '#282b23', 0, lettersRaw);

 // The raised T02 porch has a dark foundation face beneath a pale top edge.
 // The face treatment follows the existing base so doors and covers still fit.
 const {min: baseMin, max: baseMax} = bounds(foundation);
 const band = [];
 for (const axis of ['z', 'x']) {
  const across = axis === 'z' ? 0 : 2;
  const depth = axis === 'z' ? 2 : 0;
  for (const [edge, sign] of [[baseMin, -1], [baseMax, 1]]) {
   vertical(band, axis, edge[depth] + step * sign, baseMin[across], baseMax[across],
    baseMin[1], baseMax[1] - .035, sign);
  }
 }
 add('T02-RAISED-PORCH-FOUNDATION', '#343a31', 21, band);

 // Both entrance photos show the concrete extending farther from the end
 // wall. Keep the threshold, width and end levels from the existing scene.
 const {min: rampMin, max: rampMax} = bounds(ramp);
 const length = 1.52;
 const scale = length / (rampMax[0] - rampMin[0]);
 const stretched = Array.from(ramp.raw);
 for (let i = 0; i < stretched.length; i += 6) {
  stretched[i] = rampMax[0] + (stretched[i] - rampMax[0]) * scale;
  const normal = [stretched[i + 3] / scale, stretched[i + 4], stretched[i + 5]];
  const magnitude = Math.hypot(...normal) || 1;
  for (let k = 0; k < 3; k++) stretched[i + 3 + k] = normal[k] / magnitude;
 }
 const approach = add('T02-CONCRETE-ENTRY-APPROACH', '#918675', ramp.v8Material, stretched, ramp.cat);
 approach.col = Array.from(ramp.col);
 approach.v11Toilet = true;
 approach.v22GardenToilet = true;
 ramp.hidden = true;
 root.hopePhotoFinalToilets = {
  t01: {sources: ['t01', 'p_0520_0097'], finish: 'Paint on the front lintels, inner return and existing right plinth.'},
  t02: {sources: ['t02', 'p_0520_0099', 'p_0520_0102', 'p_0520_0112', 'p_0520_0114', 'p_0520_0118', 'wa27_0029', 'wa27_0030'],
   approachLength: length,
   previousApproachLength: rampMax[0] - rampMin[0],
   retainedApproachWidth: rampMax[2] - rampMin[2]},
  meshIds: ids
 };
 scene.refresh();
})(window);
