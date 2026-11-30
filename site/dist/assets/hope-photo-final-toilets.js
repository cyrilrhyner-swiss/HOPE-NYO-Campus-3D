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

 // WA0098 and the reverse view WA0097 show exposed concrete at the foot
 // of the wide cubicle. Join it to the retained slab level at both doors.
 const floor01 = part('R28-T01-FLOOR');
 const rearPlinth = part('V51-T01-REAR-PLINTH-39.937295');
 const rearLeftPlinth = part('V51-T01-REAR-PLINTH-34.130857');
 let concreteEdge = null;
 let earthApproach = null;
 if (floor01 && rearPlinth && rearLeftPlinth) {
  const slab = bounds(floor01);
  const rearFace = bounds(rearPlinth).max[2];
  const rearJamb = bounds(rearLeftPlinth).max[0];
  const width = .11;
  const outsideX = outer.max[0] + width;
  const frontZ = right.min[2] - width;
  const backZ = rearFace + width;
  const y0 = slab.min[1], y1 = slab.max[1];
  const edge = scene.boxRaw(left.min[0],y0,frontZ,outsideX,y1,slab.min[2])
   .concat(scene.boxRaw(slab.max[0],y0,slab.min[2],outsideX,y1,slab.max[2]),
    scene.boxRaw(rearJamb,y0,slab.max[2],outsideX,y1,backZ));
  const mesh = add('T01-CONCRETE-SLAB-EDGE', '#9c8d79', floor01.v8Material, edge, floor01.cat);
  mesh.v11Toilet = true;
  concreteEdge = {mesh:mesh.id, width, thresholdLevel:y1};

  // The dirt meets the narrow slab edge in both entrance photos. Tie it
  // into the surrounding courtyard soil using the existing slab levels.
  const campus = part('site-P_CAMPUS');
  if (campus) {
   const grade = y1 - .046;
   const base = bounds(campus).max[1] + .001;
   const blendWidth = 1.15;
   const ring = (margin, y) => [
    [slab.min[0] - margin, y, frontZ - margin],
    [slab.min[0] - margin, y, backZ + margin],
    [outsideX + margin, y, backZ + margin],
    [outsideX + margin, y, frontZ - margin]
   ];
   const inner = ring(0, grade), outer = ring(blendWidth, base);
   const soil = [];
   scene.addQuad(soil, ...inner, [0, 1, 0]);
   for (let i = 0; i < inner.length; i++) {
    const next = (i + 1) % inner.length;
    const a = outer[i], b = outer[next], c = inner[next], d = inner[i];
    const run = b.map((value, j) => value - a[j]);
    const rise = d.map((value, j) => value - a[j]);
    const cross = [run[1] * rise[2] - run[2] * rise[1],
     run[2] * rise[0] - run[0] * rise[2], run[0] * rise[1] - run[1] * rise[0]];
    const length = Math.hypot(...cross);
    scene.addQuad(soil, a, b, c, d, cross.map(value => value / length));
   }
   const patch = add('T01-EARTH-APPROACH', '#b58d6a', campus.v8Material ?? 4, soil, floor01.cat);
   patch.col = Array.from(campus.col);
   earthApproach = {mesh:patch.id, grade, base, blendWidth};
  }
 }

 // WA0098 looks across an open porch to the recessed children's wall.
 // The old single plane placed a floating strip of brick over the screen.
 // Each upper wall now follows its own footprint up to the sloped soffit.
 const ceiling = part('R28-T01-V46-ROOF-UNDERSIDE');
 const endPlane = part('V56-T01-END-INFILL-RIGHT');
 const frontPlane = part('V56-T01-FRONT-TOP-INFILL');
 const returnWall = part('R28-T01-WALL-D7A');
 const roofJunctions = [];
 if (ceiling && endPlane && frontPlane && returnWall) {
  const roof = bounds(ceiling);
  const bay = bounds(returnWall);
  const pitch = (roof.max[1] - roof.min[1]) / (roof.max[2] - roof.min[2]);
  const soffit = z => roof.min[1] + (z - roof.min[2]) * pitch - .012;
  function masonryHead(name, x0, x1, z0, z1) {
   const raw = scene.boxRaw(x0, outer.max[1], z0, x1, outer.max[1] + 1, z1);
   for (let i = 0; i < raw.length; i += 6) {
    if (raw[i + 1] > outer.max[1] + .5) raw[i + 1] = soffit(raw[i + 2]);
    if (raw[i + 4] > .99) {
     raw[i + 4] = 1 / Math.hypot(1, pitch);
     raw[i + 5] = -pitch * raw[i + 4];
    }
   }
   const head = add('T01-' + name, '#b89470', 17, raw, end.cat);
   head.col = Array.from(end.col);
   roofJunctions.push(head.id);
  }
  masonryHead('BLANK-END-HEAD', outer.min[0], outer.max[0], outer.min[2], outer.max[2]);
  masonryHead('ACCESSIBLE-FRONT-HEAD', bay.min[0], outer.min[0], wide.min[2], wide.max[2]);
  masonryHead('PORCH-SIDE-HEAD', bay.min[0], bay.max[0], wide.max[2], row.min[2]);
  masonryHead('RECESSED-FRONT-HEAD', inner.max[0], bay.max[0], row.min[2], row.max[2]);
  endPlane.hidden = true;
  frontPlane.hidden = true;
 }

 // The separate cubicle has two recessed cast masonry units with five
 // through-holes each. WA0098 shows brick either side of this small pair.
 const ventPiers = scene.meshes.filter(o => !o.hidden && /^R28-T01-PHOTO-WIDE-VENT-PIER-/.test(o.id));
 const ventCrosses = scene.meshes.filter(o => !o.hidden && /^R28-T01-V43-WIDE-VENT-X-/.test(o.id));
 let ventSpan = null;
 if (ventPiers.length === 3 && ventCrosses.length === 4) {
  const height = bounds(ventPiers[0]);
  const y0 = height.min[1], y1 = height.max[1];
  const z0 = wide.min[2], z1 = wide.max[2];
  const mid = (wide.min[0] + wide.max[0]) / 2;
  const pairedWidth = (wide.max[0] - wide.min[0]) * .57;
  const lo = mid - pairedWidth / 2, hi = mid + pairedWidth / 2;
  const flanks = scene.boxRaw(wide.min[0], y0, z0, lo, y1, z1)
   .concat(scene.boxRaw(hi, y0, z0, wide.max[0], y1, z1));
  const infill = add('T01-VENT-BRICK-RETURNS', '#b89470', 17, flanks, end.cat);
  infill.col = Array.from(end.col);
  const blocks = [];
  function face(p, q, r, s) {
   const a = q.map((v, i) => v - p[i]), b = r.map((v, i) => v - p[i]);
   const n = [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
   const length = Math.hypot(...n);
   scene.addQuad(blocks, p, q, r, s, n.map(v => v / length));
  }
  function block(left, right) {
   const frame = .022, front = z0 + .012, back = z1 - .010;
   const top = y1, bottom = y0;
   for (const sides of [[left,bottom,right,bottom+frame],[left,top-frame,right,top],
    [left,bottom+frame,left+frame,top-frame],[right-frame,bottom+frame,right,top-frame]]) {
    blocks.push(...scene.boxRaw(sides[0],sides[1],front,sides[2],sides[3],back));
   }
   const cx = (left+right)/2, cy = (top+bottom)/2;
   const rx = (right-left)/2-frame, ry = (top-bottom)/2-frame;
   const outline = [];
   // Four curved webs form a central diamond and four open corners.
   for (let quarter=0; quarter<4; quarter++) {
    const angle=quarter*Math.PI/2, cosine=Math.cos(angle), sine=Math.sin(angle);
    for (let i=0; i<5; i++) {
     const t=i/5, s=1-t, x=s*s+.28*s*t, y=t*t+.28*s*t;
     outline.push([cosine*x-sine*y,sine*x+cosine*y]);
    }
   }
   const vertex = (p, scale, z) => [cx + rx*p[0]*scale, cy + ry*p[1]*scale, z];
   for (let i=0; i<outline.length; i++) {
    const a=outline[i], b=outline[(i+1)%outline.length], inner=.57;
    const af=vertex(a,1,front), bf=vertex(b,1,front), ai=vertex(a,inner,front), bi=vertex(b,inner,front);
    const ab=vertex(a,1,back), bb=vertex(b,1,back), aj=vertex(a,inner,back), bj=vertex(b,inner,back);
    face(af,ai,bi,bf); face(ab,bb,bj,aj);
    face(af,bf,bb,ab); face(ai,aj,bj,bi);
   }
  }
  block(lo, mid-.003); block(mid+.003, hi);
  add('T01-CAST-VENT-BLOCKS', '#987052', 0, blocks, end.cat);
  add('T01-VENT-MORTAR-JOINT', '#907c66', 0, scene.boxRaw(mid-.003,y0,z0+.016,mid+.003,y1,z1-.012), end.cat);
  for (const mesh of [...ventPiers,...ventCrosses]) mesh.hidden = true;
  ventSpan = [lo, hi];
 }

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

 // Fill the exposed strip through the short-end wall to meet the existing
 // floor. Use the two inner jamb edges for the sill width.
 const jambs = part('EX-toilet-garden-V22-SHORT-END-DOOR-MINT-WALL-JAMBS');
 const interior = part('EX-toilet-V26-T02-common-FLOOR');
 if (jambs && interior) {
  const jambEdges = [...new Set(Array.from(jambs.raw).filter((_, i) => i % 6 === 2))].sort((a, b) => a - b);
  const {min: floorMin, max: floorMax} = bounds(interior);
  if (jambEdges.length === 4 && floorMin[0] > rampMax[0]) {
   const sill = add('T02-SHORT-END-SILL', '#a2957d', interior.v8Material,
    scene.boxRaw(rampMax[0], floorMin[1], jambEdges[1], floorMin[0], floorMax[1], jambEdges[2]), ramp.cat);
   sill.col = Array.from(interior.col);
   sill.v11Toilet = true;
   sill.v22GardenToilet = true;
  }
 }
 root.hopePhotoFinalToilets = {
  t01: {sources: ['t01', 'p_0520_0097'], roofJunctions, ventSpan, concreteEdge, earthApproach, finish: 'Paint on the front lintels, inner return and existing right plinth.'},
  t02: {sources: ['t02', 'p_0520_0099', 'p_0520_0102', 'p_0520_0112', 'p_0520_0114', 'p_0520_0118', 'wa27_0029', 'wa27_0030'],
   approachLength: length,
   previousApproachLength: rampMax[0] - rampMin[0],
   retainedApproachWidth: rampMax[2] - rampMin[2]},
  meshIds: ids
 };
 scene.refresh();
})(window);
