// Garden path section beyond the two blue posts, referenced in WA0029 and
// WA0031. Reconnect to the existing near curve and distant toilet approach.
(function (root) {
 'use strict';

 const scene = root.hopePhotoCorrectionScene;
 const near = root.hopePhotoGardenPath;
 if (!scene || !near?.initialized || root.hopePhotoFinalLandscape) return;
 const active = id => scene.meshes.find(mesh => mesh.id === id && !mesh.hidden && mesh.raw?.length);
 const path = active('HOPE-PHOTO-GARDEN-PATH-DISTANT-RETAINED');
 if (!path) return;

 const cut = 60.25;
 const level = path.raw[1];
 const tolerance = .002;
 const edgesAtJoin = [];
 const far = [];
 function clipToFar(triangle) {
  const points = [];
  for (let i = 0; i < triangle.length; i++) {
   const a = triangle[i], b = triangle[(i+1) % triangle.length];
   const inside = a[2] >= cut, nextInside = b[2] >= cut;
   if (inside) points.push(a);
   if (inside !== nextInside) {
    const t = (cut-a[2])/(b[2]-a[2]);
    points.push(a.map((value,j) => j === 2 ? cut : value + (b[j]-value)*t));
   }
  }
  return points;
 }
 for (let i=0; i<path.raw.length; i+=18) {
  const triangle = [0, 6, 12].map(j => Array.from(path.raw.slice(i+j,i+j+6)));
  if (triangle.some(vertex => Math.abs(vertex[1] - level) > tolerance)) return;
  const kept = clipToFar(triangle);
  for (const vertex of kept) {
   if (vertex[2] === cut) edgesAtJoin.push(vertex[0]);
  }
  for (let j=1; j+1<kept.length; j++) far.push(...kept[0],...kept[j],...kept[j+1]);
 }
 if (!far.length || edgesAtJoin.length < 2) return;
 const farLeft = Math.min(...edgesAtJoin), farRight = Math.max(...edgesAtJoin);
 const [nearLeft, nearRight] = near.join.x;
 if (Math.abs(near.join.z-45.8) > tolerance || Math.abs(farLeft-48.215) > tolerance ||
     Math.abs(farRight-49.665) > tolerance || Math.abs(nearLeft-48.775) > tolerance ||
     Math.abs(nearRight-50.225) > tolerance) return;

 const sections = [
  [near.join.z, nearLeft, nearRight],
  [46.55,47.65,50.12],
  [48.10,47.40,50.07],
  [50.10,47.22,49.95],
  [52.40,47.17,49.77],
  [54.80,47.34,49.75],
  [57.30,47.66,49.55],
  [cut,farLeft,farRight]
 ];
 const middle = [];
 for (let i=1; i<sections.length; i++) {
  const [z0,left0,right0] = sections[i-1], [z1,left1,right1] = sections[i];
  scene.addQuad(middle,[left0,level,z0],[left1,level,z1],[right1,level,z1],[right0,level,z0],[0,1,0]);
 }

 // Existing markers are grouped into paired 30-triangle bed and shoot
 // symbols. Clear only the complete pairs crossed by the revised path.
 const beds = active('HOPE-PHOTO-GARDEN-RETAINED-BED-MARKERS') || active('garden-beds');
 const shoots = active('HOPE-PHOTO-GARDEN-RETAINED-CROP-MARKERS') || active('garden-shoots');
 const markerSize = 30*18;
 const keptBeds = [], keptShoots = [];
 let cleared = 0;
 function markerCrossesPath(loX,loZ,hiX,hiZ) {
  for (let j=1; j<sections.length; j++) {
   const [a, leftA, rightA] = sections[j-1], [b, leftB, rightB] = sections[j];
   const start = Math.max(a,loZ), end = Math.min(b,hiZ);
   if (start > end) continue;
   const left = Math.min(leftA+(leftB-leftA)*(start-a)/(b-a),leftA+(leftB-leftA)*(end-a)/(b-a));
   const right = Math.max(rightA+(rightB-rightA)*(start-a)/(b-a),rightA+(rightB-rightA)*(end-a)/(b-a));
   if (hiX > left && loX < right) return true;
  }
  return false;
 }
 if (beds && shoots && beds.raw.length === shoots.raw.length && beds.raw.length % markerSize === 0) {
  for (let i=0; i<beds.raw.length; i+=markerSize) {
   const bed = beds.raw.slice(i,i+markerSize), shoot = shoots.raw.slice(i,i+markerSize);
   let loX = Infinity, loZ = Infinity, hiX = -Infinity, hiZ = -Infinity;
   for (const source of [bed,shoot]) {
    for (let j=0; j<source.length; j+=6) {
     loX = Math.min(loX,source[j]);
     hiX = Math.max(hiX,source[j]);
     loZ = Math.min(loZ,source[j+2]);
     hiZ = Math.max(hiZ,source[j+2]);
    }
   }
   if (markerCrossesPath(loX,loZ,hiX,hiZ)) {
    cleared++;
   } else {
    keptBeds.push(...bed);
    keptShoots.push(...shoot);
   }
  }
 }

 const meshIds = [];
 function replace(id,raw,source) {
  const rgb = source.col.map(value => Math.round(value*255).toString(16).padStart(2,'0')).join('');
  const mesh = scene.pushRuntimeMesh(id,source.cat,'#'+rgb,source.alpha,raw,source.roof,source.photoOnly);
  mesh.col = source.col.slice();
  mesh.v8Material = source.v8Material;
  mesh.hopePhotoFinalGardenPath = true;
  meshIds.push(id);
 }
 replace('HOPE-PHOTO-GARDEN-PATH-BROAD-BEND',middle,path);
 replace('HOPE-PHOTO-GARDEN-PATH-FAR-END',far,path);
 path.hidden = true;
 if (cleared && keptBeds.length && keptShoots.length) {
  replace('HOPE-PHOTO-GARDEN-PATH-CLEAR-BEDS',keptBeds,beds);
  replace('HOPE-PHOTO-GARDEN-PATH-CLEAR-SHOOTS',keptShoots,shoots);
  beds.hidden = true;
  shoots.hidden = true;
 }
 root.hopePhotoFinalLandscape = {
  sources:['wa27_0029','wa27_0031','oct26_garden'], pathSections:sections, level,
  replacedPath:path.id, clearedMarkerPairs:cleared, meshIds,
  limits:'Approximate mid-garden path margins from the October photos.'
 };
 scene.refresh?.();
})(window);
