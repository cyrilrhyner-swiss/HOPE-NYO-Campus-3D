// Keep the walkable substrates and their heights. WA0086 shows the worn
// finish at the nursery office, WA0066/0069 the rear steps, and WA0081/0084
// the dustier concrete below the primary veranda.
(function (root) {
 'use strict';
 const scene = root.hopePhotoCorrectionScene;
 if (!scene || root.hopeVerandaConcrete) return;

 const finishes = [
  ['nursery', '#b1a999', /^(?:EX-Averanda_(?:floor|nosing)|EX-A-HOPE-PHOTO-OFFICE-APRON)$/],
  ['nursery', '#a49a88', /^EX-A-V11-TEACHERROOM-PORCH-FLOOR$/],
  ['nursery', '#aa9b86', /^(?:V12-A-OPPOSITE-CONCRETE-WALK|EX-A-HOPE-PHOTO-OFFICE-END-WALK-RETURN)$/],
  ['nursery', '#b7a993', /^V12-A-DOOR-THRESHOLD-LANDING-[0-2]$/],
  ['nursery', '#b1a38c', /^(?:EX-A-V25-VERANDA-ACCESS-APRONS|EX-A-PHOTO-BABY-VERANDA-LOWER-LANDING|HOPE-PHOTO-A-VERANDA-END-TREAD)$/],
  ['primary', '#aaa79c', /^EX-B-(?:PHOTO-VERANDA-FLOOR|V11-TEACHERROOM-PORCH-FLOOR)$/],
  ['primary', '#b0a596', /^EX-B-PHOTO-VERANDA-(?:GARDEN-LANDING|LOWER-FOOT-STRIP)$/],
  ['primary', '#ac9b82', /^EX-B-PHOTO-VERANDA-GARDEN-TREAD$/],
  ['primary', '#b1a795', /^EX-B-PHOTO-VERANDA-CLASSROOM-APPROACHES$/]
 ];
 const surfaces = [];
 for (const o of scene.meshes) {
  if (o.hidden || !o.raw?.length) continue;
  const finish = finishes.find(([, , ids]) => ids.test(o.id));
  if (!finish) continue;
  const [tile, color] = finish;
  o.col = color.match(/[\da-f]{2}/g).map(pair => parseInt(pair, 16) / 255);
  o.hopeExteriorFinish = 2;
  o.hopeVerandaConcrete = tile;
  surfaces.push(o.id);
 }

 const office = scene.meshes.find(o => o.id === 'EX-A-V11-TEACHERROOM-PORCH-FLOOR' && !o.hidden);
 const wear = [];
 if (office) {
  const bounds = [Infinity, Infinity, -Infinity, -Infinity];
  let top = -Infinity;
  for (let i = 0; i < office.raw.length; i += 6) {
   const [x, y, z] = office.raw.subarray(i, i + 3);
   bounds[0] = Math.min(bounds[0], x); bounds[2] = Math.max(bounds[2], x);
   bounds[1] = Math.min(bounds[1], z); bounds[3] = Math.max(bounds[3], z);
   top = Math.max(top, y);
  }
  const [x0, z0, x1, z1] = bounds;
  // Approximate the pale, uneven mark running out from the office corner.
  // Each strip tapers before reaching the opening or the slab edges.
  const trace = [
   [.25, .54, 0], [.32, .53, .027], [.41, .51, .054],
   [.46, .55, .046], [.53, .48, .037], [.60, .49, .056],
   [.68, .42, .042], [.76, .44, .021], [.82, .39, 0]
  ];
  const point = ([x, z, width], side) => [
   x0 + x * (x1 - x0), top + .0015, z0 + (z + width * side) * (z1 - z0)
  ];
  const core = [], edge = [];
  function strip(raw, a, b, low, high) {
   if (!a[2]) raw.push(...point(a, low), 0, 1, 0, ...point(b, high), 0, 1, 0, ...point(b, low), 0, 1, 0);
   else if (!b[2]) raw.push(...point(a, high), 0, 1, 0, ...point(b, high), 0, 1, 0, ...point(a, low), 0, 1, 0);
   else scene.addQuad(raw, point(a, high), point(b, high), point(b, low), point(a, low), [0, 1, 0]);
  }
  for (let i = 1; i < trace.length; i++) {
   const a = trace[i - 1], b = trace[i];
   strip(core, a, b, -1, 1);
   strip(edge, a, b, -1.65, -1);
   strip(edge, a, b, 1, 1.65);
  }
  for (const [part, raw, alpha] of [['CORE', core, .26], ['EDGE', edge, .11]]) {
   const o = scene.pushRuntimeMesh('EX-A-OFFICE-CONCRETE-WEAR-' + part, 'details', '#d9c5a9', alpha, raw, false, false);
   o.v8Material = 21;
   o.hopeConcreteWear = true;
   wear.push(o.id);
  }
 }
 // The two October angles show a single mitred joint from the upper
 // veranda corner to the lower landing corner, and dirt at the riser foot.
 const landing = root.hopePhotoAVerandaLanding;
 const tread = root.hopePhotoPassageGround?.surfaces.find(o => o.id === 'HOPE-PHOTO-A-VERANDA-END-TREAD');
 const cornerDetails = [];
 if (landing?.landing && tread && Math.abs(tread.top - landing.level) < .001) {
  const [outer, end] = landing.landing;
  const inner = tread.polygon[0];
  const dx = inner[0] - outer[0], dz = inner[1] - outer[1];
  const length = Math.hypot(dx, dz), top = landing.level;
  // Inset both ends by the line width so the finish stays on the top plane.
  const along = t => [
   outer[0] + dx * t, top + .0015, outer[1] + dz * t
  ];
  const side = (p, sign) => [p[0] - sign * dz * .004 / length, p[1], p[2] + sign * dx * .004 / length];
  const near = along(.008 / length), far = along(1 - .008 / length);
  const seam = [];
  scene.addQuad(seam, side(near, 1), side(far, 1), side(far, -1), side(near, -1), [0, 1, 0]);

  // Short uneven streaks rise from the soil-facing edge. Anchor them to the
  // same front plane, with a slight depth offset and gaps of bare concrete.
  const marks = [], faceZ = outer[1] - .0015;
  const streaks = [[.06,.07,.40],[.15,.11,.67],[.31,.06,.33],[.41,.10,.73],[.55,.05,.43],[.68,.09,.52],[.84,.06,.35]];
  const riserPoint = (t, height) => [outer[0] + t * (end[0] - outer[0]), tread.bottom + height * (top - tread.bottom), faceZ];
  for (const [start, width, height] of streaks) {
   scene.addQuad(marks, riserPoint(start, .02), riserPoint(start + width * .25, height * .68),
    riserPoint(start + width * .64, height), riserPoint(start + width, .02), [0, 0, -1]);
  }
  for (const [part, raw, color, alpha] of [
   ['MITRE', seam, '#544d3e', .82], ['RISER-WEAR', marks, '#625943', .30]
  ]) {
   const o = scene.pushRuntimeMesh('EX-A-VERANDA-CORNER-' + part, 'details', color, alpha, raw, false, false);
   o.v8Material = 21;
   o.v14Building = 'A';
   o.hopeConcreteWear = true;
   cornerDetails.push(o.id);
  }
 }
 root.hopeVerandaConcrete = {surfaces, wear, cornerDetails,
  sources: ['p_0520_0086', 'p_0518_0066', 'p_0518_0069', 'p_0520_0081', 'p_0520_0084', 'oct26_a_corner', 'oct26_passage']};
 if (surfaces.length) scene.refresh?.();
})(window);
