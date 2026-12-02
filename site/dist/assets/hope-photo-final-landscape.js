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

 function triangle(raw,a,b,c) {
  const u=b.map((value,i)=>value-a[i]),v=c.map((value,i)=>value-a[i]);
  const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...normal);
  if(length<1e-8) return;
  const direction=normal[1]<0?-1:1,n=normal.map(value=>value*direction/length);
  for(const point of direction<0?[a,c,b]:[a,b,c]) raw.push(...point,...n);
 }
 function strip(raw,a,b,c,d) {
  triangle(raw,a,b,c);
  triangle(raw,a,c,d);
 }

 function finishCourtyardJoin() {
  const campus=active('site-P_CAMPUS');
  if(!campus) return null;
  const [left,entry]=near.leftSoilExtent[0];
  const right=near.rightMargin[0][0];
  const start=entry-1.08,base=campus.raw[1]+.001;
  const ground=[];
  const low=[[left-.32,base,start],[left,base,start],[right,base,start],[right+.32,base,start]];
  const high=[[left-.32,base,entry],[left,level,entry],[right,level,entry],[right+.32,base,entry]];
  for(let i=1;i<low.length;i++) strip(ground,low[i-1],high[i-1],high[i],low[i]);
  const id='HOPE-PHOTO-GARDEN-PATH-COURTYARD-JOIN';
  replace(id,ground,campus);
  return {mesh:id,start,entry,base};
 }

 function finishGardenShoulders() {
  const garden=active('site-P_GARDEN');
  if(!garden) return null;
  const ground=garden.raw[1];
  if(Math.abs(level-ground)<.015||garden.raw.some((v,i)=>i%6===1&&Math.abs(v-ground)>.002)) return null;
  const lawn=active('V22-T02-GROUND-GRASS-AROUND-PLINTH-AND-LIDS');
  const end=69.9;
  const edgeSections=lawn ? sections.concat([[end,farLeft,farRight]]) : sections;
  const edgeEnd=edgeSections.at(-1)[0];
  const soil=[],verge=[],leaves=[];
  // WA0029 and WA0031 show a compact track with ragged, low margins.
  // Fill the open edge down to the retained garden surface, without moving
  // the established walking ribbon or changing the flat model datum.
  const stations=[];
  for(let i=1;i<edgeSections.length;i++) {
   const [z0,a0,b0]=edgeSections[i-1],[z1,a1,b1]=edgeSections[i];
   const count=Math.ceil((z1-z0)/.40);
   for(let j=0;j<count;j++) {
    const t=j/count;
    stations.push([z0+(z1-z0)*t,a0+(a1-a0)*t,b0+(b1-b0)*t]);
   }
  }
  stations.push(edgeSections.at(-1));
  for(const side of [-1,1]) {
   const column=side<0?1:2;
   function leafPoint(offset,y,z) {
    const i=Math.max(1,edgeSections.findIndex(s=>s[0]>=z));
    const a=edgeSections[i-1],b=edgeSections[i],t=(z-a[0])/(b[0]-a[0]);
    return [a[column]+(b[column]-a[column])*t+side*offset,y,z];
   }
   const rows=stations.map(([z,left,right],i)=>{
    const x=side<0?left:right;
    const endTaper=Math.min(1,(z-edgeSections[0][0])/.7,(edgeEnd-z)/.8);
    const width=(.32+.066*Math.sin(i*1.83+side)+.036*Math.sin(i*.86))*endTaper;
    // The far shoulder blends into the higher lawn at the toilet.
    const blend=lawn ? Math.max(0,Math.min(1,(z-67.8)/1.10)) : 0;
    const vergeLevel=lawn ? ground+(lawn.raw[1]-ground)*blend : ground;
    const rise=(level-vergeLevel)*endTaper;
    const soilPoint=[x+side*width*.58,level-rise*.54,z];
    const vergePoint=[x+side*width,level-rise+.003*endTaper,z];
    return {width,inner:[x,level,z],soil:soilPoint,outer:vergePoint};
   });
   for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i];
    strip(soil,a.inner,b.inner,b.soil,a.soil);
    strip(verge,a.soil,b.soil,b.outer,a.outer);
    if(Math.sin(i*14.81+side)>.66||b.width<.17) continue;
    const [,y,z]=b.outer;
    // A few low leaves at irregular intervals, as in the orchard margin.
    for(let j=0;j<4;j++) {
     const spread=.018+.012*(j%3),length=.08+.022*Math.sin(i+j*2);
     const offset=b.width-.032,baseZ=z+(j-1.5)*.035;
     const mid=offset+length*.55,midY=y+.055+.023*Math.sin(i*2+j),midZ=baseZ+.013;
     const base=leafPoint(offset,y+.002,baseZ),middle=leafPoint(mid,midY,midZ);
     const tip=leafPoint(offset+length,y+.031+(j%3)*.013,baseZ+(j-1.5)*.033);
     const left=leafPoint(mid,midY-.008,midZ-spread),right=leafPoint(mid,midY-.008,midZ+spread);
     triangle(leaves,base,left,middle);
     triangle(leaves,middle,left,tip);
     triangle(leaves,base,middle,right);
     triangle(leaves,middle,tip,right);
    }
   }
  }
  const additions=[];
  for(const [kind,raw,color,material] of [['SOIL',soil,'#97745e',4],['VERGE',verge,'#827552',4],['LOW-LEAVES',leaves,'#596e41',5]]) {
   const id='HOPE-PHOTO-GARDEN-BEND-'+kind;
   const detail=scene.pushRuntimeMesh(id,'terrain',color,1,raw,false,false);
   detail.v8Material=material;
   additions.push(id);
   meshIds.push(id);
  }
  return {sources:['wa27_0029','wa27_0031','oct26_garden'],ground,sections:edgeSections,meshIds:additions};
 }

 root.hopePhotoFinalLandscape = {
  sources:['wa27_0029','wa27_0031','oct26_garden'], pathSections:sections, level,
  replacedPath:path.id, clearedMarkerPairs:cleared, meshIds,
  courtyardJoin:finishCourtyardJoin(), shoulders:finishGardenShoulders(),
  limits:'The approach and path margins follow the October photos. The transitions are visual estimates between the existing model levels.'
 };
 scene.refresh?.();
})(window);
