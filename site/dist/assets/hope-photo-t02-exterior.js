// Visible garden-latrine details in the May entrance and service-end photographs.
(function (root) {
 'use strict';
 const scene = root.hopePhotoCorrectionScene;
 if (!scene || root.hopePhotoT02Exterior) return;

 const find = id => scene.meshes.find(o => o.id === id && o.raw?.length);
 const garden = name => find('EX-toilet-garden-V22-' + name);
 const wall = garden('MASONRY-ENTRY-END');
 const vent = garden('MINT-SHORT-END-CURVED-BREEZE-BLOCKS');
 const lintel = garden('MINT-SHORT-END-BROAD-HEADER');
 const cast = find('HOPE-PHOTO-T01-CAST-VENT-BLOCKS');
 const joint = find('HOPE-PHOTO-T01-VENT-MORTAR-JOINT');
 const piers = [garden('MINT-ENTRY-WING-END-PIERS'), garden('MINT-LONG-SCREEN-ENTRY-PIERS')];
 const bands = ['ENTRY-WING', 'ENTRY', 'BLANK-END', 'LONG-SCREEN'].map(name => garden('DARK-WALL-' + name + '-BASE'));
 const corner = garden('MINT-ENTRY-STEPPED-UPPER-CORNER');
 const sideWalls = [garden('MINT-WALL-FRONT'), garden('MINT-WALL-REAR')];
 const vessel = find('EX-toilet-garden-V21-OPEN-BLUE-ENTRY-CONTAINER');
 if (![wall, vent, lintel, cast, joint, vessel, corner, ...sideWalls, ...piers, ...bands].every(Boolean)) return;

 function bounds(o) {
  const b = [Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (let i=0; i<o.raw.length; i+=6) for (let axis=0; axis<3; axis++) {
   b[axis]=Math.min(b[axis],o.raw[i+axis]);
   b[axis+3]=Math.max(b[axis+3],o.raw[i+axis]);
  }
  return b;
 }

 function replace(o, raw) {
  // The sheet and masonry helpers use different winding conventions.
  // Make the surfaces front-facing from the direction of their saved normals.
  for (let i=0; i<raw.length; i+=18) {
   const ax=raw[i+6]-raw[i], ay=raw[i+7]-raw[i+1], az=raw[i+8]-raw[i+2];
   const bx=raw[i+12]-raw[i], by=raw[i+13]-raw[i+1], bz=raw[i+14]-raw[i+2];
   if ((ay*bz-az*by)*raw[i+3]+(az*bx-ax*bz)*raw[i+4]+(ax*by-ay*bx)*raw[i+5] < 0) {
    for (let j=0; j<6; j++) [raw[i+6+j],raw[i+12+j]]=[raw[i+12+j],raw[i+6+j]];
   }
  }
  scene.replaceMesh(o, raw);
  delete o.pickBounds;
 }

 // WA0099 resolves the eight corner openings and two central holes. The
 // pair is recessed in the brick and sits directly on the painted lintel.
 const wb = bounds(wall), hb = bounds(lintel);
 const doorStations = [...new Set(Array.from(wall.raw).filter((_,i) => i%6===2))].sort((a,b) => a-b);
 const left = doorStations[1], right = doorStations.at(-2);
 const mid = (left+right)/2;
 const width = (right-left)*.74;
 const low = hb[4], high = low+.215, lo = mid-width/2, hi = mid+width/2;
 const wallRaw = [];
 for (const [a,b,y0,y1] of [[wb[2],left,wb[1],wb[4]],[right,wb[5],wb[1],wb[4]],
  [left,right,hb[1],low],[left,lo,low,high],[hi,right,low,high],[left,right,high,wb[4]]]) {
  wallRaw.push(...scene.boxRaw(wb[0],y0,a,wb[3],y1,b));
 }
 // The long faces are green render right up to the entrance corner in both
 // entrance photographs. Continue that surface over the short wall's 18 cm
 // thickness and the high end of the roof slope, keeping its outer face brick.
 const brick=[], returns=Array.from(corner.raw);
 for (let i=0; i<wallRaw.length; i+=18) {
  const z=wallRaw[i+2], isEndFace=Math.abs(wallRaw[i+5])>.99 &&
   (Math.abs(z-wb[2])<.00001 || Math.abs(z-wb[5])<.00001);
  if (!isEndFace) brick.push(...wallRaw.slice(i,i+18));
 }
 for (let i=0; i<sideWalls.length; i++) {
  const z=i===0?wb[2]:wb[5], top=bounds(sideWalls[i])[4];
  scene.addQuad(returns,[wb[0],wb[1],z],[wb[3],wb[1],z],[wb[3],top,z],[wb[0],top,z],[0,0,i===0?-1:1]);
 }
 replace(wall,brick);
 replace(corner,returns);

 // The other toilet's close-up resolves the same cast pattern. Reuse its
 // section, turn it onto this end face and fit it between these masonry jambs.
 const basis = bounds(cast);
 const sx = (wb[3]-wb[0]-.023)/(basis[5]-basis[2]);
 const sy = (high-low)/(basis[4]-basis[1]), sz = width/(basis[3]-basis[0]);
 const blocks = [];
 for (const source of [cast,joint]) {
  for (let i=0; i<source.raw.length; i+=6) {
   const r=source.raw;
   const nx=r[i+5]/sx, ny=r[i+4]/sy, nz=-r[i+3]/sz, length=Math.hypot(nx,ny,nz);
   blocks.push(wb[0]+.014+(r[i+2]-basis[2])*sx,low+(r[i+1]-basis[1])*sy,
    hi-(r[i]-basis[0])*sz,nx/length,ny/length,nz/length);
  }
 }
 replace(vent,blocks);
 vent.v8Material=0;
 vent.col=[.43,.33,.255];

 // In WA0099 and WA0112 the lowest brick course bears directly on the pale
 // platform. Black paint ends at the feet of the four green approach piers.
 const feet = [];
 for (const pier of piers) {
  const base=bounds(pier)[1], top=base+.135, lower=Array.from(pier.raw), upper=Array.from(pier.raw);
  for (let i=1; i<lower.length; i+=6) {
   lower[i]=Math.min(lower[i],top);
   upper[i]=Math.max(upper[i],top);
  }
  feet.push(...lower);
  replace(pier,upper);
 }
 replace(bands[0],feet);
 for (const band of bands.slice(1)) band.hidden=true;

 // The primary T02 photograph shows the movable cut-plastic vessel on the
 // soil in front of the near wing, clear of both the straight ramp and porch.
 const vb=bounds(vessel), wing=bounds(piers[0]);
 const center=[wb[0]-.62, (right+wing[5])/2+.08];
 const raw=Array.from(vessel.raw);
 for (let i=0; i<raw.length; i+=6) {
  raw[i]+=center[0]-(vb[0]+vb[3])/2;
  raw[i+2]+=center[1]-(vb[2]+vb[5])/2;
 }
 replace(vessel,raw);
 root.hopePhotoT02Exterior={sources:['t02','p_0520_0099','p_0520_0102','p_0520_0112','p_0520_0114','p_0520_0118'],
  geometry:{ventOpening:[lo,low,hi,high],ventRecess:.014,doorOpening:[left,right],
   paintedFootHeight:.135,vesselCenter:center},
  limits:'Vent size, reveal depth and paint height are photo estimates. The loose container position represents the entrance photograph in which it appears.'};
 scene.refresh();
})(window);
