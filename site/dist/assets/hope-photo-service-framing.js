/* The October cooking-room roof, visible cable drops and May garden-toilet vents. */
(function (root) {
 'use strict';
 const scene = root.hopePhotoCorrectionScene;
 if (!scene || root.hopePhotoServiceFraming) return;
 const active = id => scene.meshes.find(o => o.id === id && !o.hidden && !o.r28Retired && o.raw?.length);
 function bounds(raw) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < raw.length; i += 6) for (let j = 0; j < 3; j++) {
   b[j] = Math.min(b[j], raw[i+j]);
   b[j+3] = Math.max(b[j+3], raw[i+j]);
  }
  return b;
 }

 // boxRaw uses a different face ordering from the cut masonry. Match the
 // winding to the final world-space normal for both renderers.
 function orient(raw) {
  for (let i = 0; i < raw.length; i += 18) {
   const ax = raw[i+6]-raw[i], ay = raw[i+7]-raw[i+1], az = raw[i+8]-raw[i+2];
   const bx = raw[i+12]-raw[i], by = raw[i+13]-raw[i+1], bz = raw[i+14]-raw[i+2];
   const facing = (ay*bz-az*by)*raw[i+3] + (az*bx-ax*bz)*raw[i+4] + (ax*by-ay*bx)*raw[i+5];
   if (facing < 0) for (let k = 0; k < 6; k++) {
    [raw[i+6+k], raw[i+12+k]] = [raw[i+12+k], raw[i+6+k]];
   }
  }
  return raw;
 }

 function kitchen() {
  const sheet = active('HOPE-PHOTO-KITCHEN-ROOF-UNDERSIDE');
  const front = active('R28-V36-KITCHEN-FRONT-WALL--11.57');
  const rear = active('HOPE-PHOTO-KITCHEN-REAR-VENTED-WALL');
  const original = scene.meshes.filter(o => !o.hidden && o.roof &&
   /^R28-(?:V47-KITCHEN-TRUSS-(?:TOP|BOTTOM|WEB)|V36-KITCHEN-ROOF-RAIL)-/.test(o.id));
  if (!sheet || !front || !rear || original.length !== 25) return null;
  const f = bounds(front.raw), r = bounds(rear.raw), s = bounds(sheet.raw);
  const x0 = r[0], x1 = r[3], z0 = (f[2]+f[5])/2, z1 = (r[2]+r[5])/2;
  function lowAtEdge(z) {
   let y = Infinity;
   for (let i = 0; i < sheet.raw.length; i += 6) {
    if (Math.abs(sheet.raw[i+2]-z) < .001) y = Math.min(y, sheet.raw[i+1]);
   }
   return y;
  }
  const low = lowAtEdge(s[2]), high = lowAtEdge(s[5]), slope = (high-low)/(s[5]-s[2]);
  if (!Number.isFinite(slope) || z0 <= s[2] || z1 >= s[5] || x1-x0 < 8) return null;
  const bearing = z => low+(z-s[2])*slope;
  const raw = [];
  function member(xa, za, xb, zb, bottom, top) {
   const part = scene.boxRaw(xa,bottom,za,xb,top,zb);
   for (let i = 0; i < part.length; i += 6) {
    part[i+1] += bearing(part[i+2]);
    const nx = part[i+3], ny = part[i+4], nz = part[i+5]-slope*ny, len = Math.hypot(nx,ny,nz);
    part[i+3] = nx/len; part[i+4] = ny/len; part[i+5] = nz/len;
   }
   raw.push(...orient(part));
  }

  // WA0022 looks along the drain. The two ladder frames run across that
  // sightline, parallel to the sheet folds. The slender rails cross the
  // frames, bearing on their upper chords and meeting the corrugations.
  const trussX = [.33,.67].map(t => x0+(x1-x0)*t);
  const railZ = Array.from({length:7}, (_,i) => z0+(z1-z0)*(.08+.14*i));
  for (const z of railZ) member(x0,z-.017,x1,z+.017,-.043,0);
  for (const x of trussX) {
   member(x-.026,z0,x+.026,z1,-.098,-.043);
   member(x-.026,z0,x+.026,z1,-.322,-.272);
   for (let i = 0; i < 7; i++) {
    const z = z0+.06+(z1-z0-.12)*i/6;
    member(x-.015,z-.015,x+.015,z+.015,-.272,-.098);
   }
  }
  const frame = scene.pushRuntimeMesh('HOPE-PHOTO-KITCHEN-ROOF-STEEL',sheet.cat,'#78433b',1,raw,true,false);
  frame.v8Material = 9;
  for (const o of original) o.hidden = true;
  // WA0022 shows a curved loose cable at the nearer upper chord and a
  // shorter-looking drop from the farther lower chord. The retained frame
  // sets their attachment heights. The cable shapes are visual estimates.
  const cableDrops = [];
  if (scene.v17TubeRaw) {
   const paths = [
    {name:'NEAR', z:50.23, chord:-.089, offsets:[
     [-.024,0,0],[-.038,-.071,.005],[-.05,-.154,.019],[-.054,-.294,.004],
     [-.065,-.405,.002],[-.077,-.515,-.043],[-.09,-.617,-.112],[-.10,-.68,-.169]]},
    {name:'FAR', z:49.78, chord:-.320, offsets:[
     [0,0,0],[-.004,-.132,-.038],[-.016,-.293,-.07],[-.027,-.46,-.087],[-.041,-.604,-.118]]}
   ];
   for (const [i,{name,z,chord,offsets}] of paths.entries()) {
    const x = trussX[i], y = bearing(z)+chord;
    const points = offsets.map(([dx,dy,dz]) => [x+dx,y+dy,z+dz]);
    const cable = scene.pushRuntimeMesh('HOPE-PHOTO-KITCHEN-ROOF-CABLE-'+name,
     frame.cat,'#353733',1,orient(scene.v17TubeRaw(points,.004,6)),true,frame.photoOnly);
    cable.v8Material = 9;
    cableDrops.push({mesh:cable.id,points});
   }
  }
  return {source:'wa27_0022',mesh:frame.id,trussX,railZ,cableDrops,stationsEstimated:true,sectionsEstimated:true};
 }

 function gardenVents() {
  const cast = active('HOPE-PHOTO-T01-CAST-VENT-BLOCKS');
  const joint = active('HOPE-PHOTO-T01-VENT-MORTAR-JOINT');
  if (!cast || !joint) return null;
  const basis = bounds(cast.raw), groups = [];
  for (const side of ['FRONT','REAR']) {
   const prefix = 'EX-toilet-garden-V22-MINT-', wall = active(prefix+'WALL-'+side);
   if (!wall) return null;
   const shell = bounds(wall.raw);
   const xs = [...new Set(Array.from(wall.raw).filter((_,i)=>i%6===0))];
   const openingEdge = value => xs.reduce((best,x)=>Math.abs(x-value)<Math.abs(best-value)?x:best);
   for (let i = 0; i < 4; i++) {
    const mesh = active(prefix+side+'-'+i+'-CURVED-BREEZE-BLOCKS');
    if (!mesh) return null;
    const b = bounds(mesh.raw), lo = openingEdge(b[0]), hi = openingEdge(b[3]);
    if (Math.abs(lo-b[0])>.01 || Math.abs(hi-b[3])>.01 || hi-lo<.4) return null;
    const min = [lo,b[1],shell[2]+.01], max = [hi,b[4],shell[5]-.01];
    groups.push({mesh,min,max});
   }
  }
  // Both elevations show pairs with four corner voids and a central opening
  // per unit. Fit the existing cast profile to each original wall cut, with
  // a narrow mortar joint. The blocks take the mint finish of these walls.
  for (const {mesh,min,max} of groups) {
   const scale = min.map((p,k)=>(max[k]-p)/(basis[k+3]-basis[k]));
   const raw = [];
   for (const source of [cast,joint]) {
    for (let i = 0; i < source.raw.length; i += 6) {
     const n = scale.map((v,k)=>source.raw[i+3+k]/v), len = Math.hypot(...n);
     for (let k = 0; k < 3; k++) raw.push(min[k]+(source.raw[i+k]-basis[k])*scale[k]);
     raw.push(n[0]/len,n[1]/len,n[2]/len);
    }
   }
   scene.replaceMesh(mesh,orient(raw));
   delete mesh.pickBounds;
  }
  return {sources:['p_0520_0099','p_0520_0112','p_0520_0114','p_0520_0118'],
   pairedVents:groups.map(({mesh,min,max})=>({id:mesh.id,min,max})),estimatedRecess:.01};
 }

 const framing = kitchen(), vents = gardenVents();
 if (!framing && !vents) return;
 root.hopePhotoServiceFraming = {framing,vents};
 scene.refresh?.();
})(window);
