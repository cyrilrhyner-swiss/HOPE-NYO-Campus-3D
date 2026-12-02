// Photo 8 shows low plants on the tank side of the path and a thicker
// clump beyond RT03. Size and placement are visual estimates.
(function (root) {
 'use strict';

 const scene = root.hopePhotoCorrectionScene;
 const grass = root.hopePhotoGardenPath;
 const tank = scene?.entities.rt03?.pos;
 if (!tank || !grass?.initialized || root.hopePhotoRT03Planting) return;

 const y = .006;
 const bushes = [
  {x:52.55,z:43.53,r:.57,h:.64},
  {x:53.18,z:43.12,r:.73,h:.91},
  {x:53.83,z:43.39,r:.62,h:.72},
  {x:54.09,z:42.65,r:.51,h:.47},
  {x:55.00,z:43.38,r:.65,h:.64},
  {x:54.40,z:44.25,r:.65,h:.81}
 ];
 const foliage = [[],[],[]], crops = [];
 const palette = ['#4d7035','#648337','#6d8b40'];
 const random = (seed, channel) => {
  const q = Math.sin(seed*127.1+channel*311.7)*43758.5453;
  return q-Math.floor(q);
 };
 const inGrass = (x,z) => {
  const p = grass.grassPolygon;
  let inside = false;
  for (let i=0,j=p.length-1;i<p.length;j=i++) {
   const [ax,az]=p[i], [bx,bz]=p[j];
   if ((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside && Math.hypot(x-tank[0],z-tank[2])>1.42;
 };
 function addLeaf(raw, p, heading, length, halfWidth, rise, onGround = inGrass) {
  const [x,yy,z]=p, vx=Math.cos(heading),vz=Math.sin(heading);
  const centre=[x+vx*length*.49, yy+rise*.64+.014, z+vz*length*.49];
  const ring=[
   p,
   [centre[0]-vz*halfWidth, yy+rise*.46, centre[2]+vx*halfWidth],
   [x+vx*length,yy+rise,z+vz*length],
   [centre[0]+vz*halfWidth, yy+rise*.46, centre[2]-vx*halfWidth]
  ];
  if (!ring.every(q=>onGround(q[0],q[2]))) return;
  for (let i=0;i<ring.length;i++) {
   const a=ring[i], b=ring[(i+1)%ring.length];
   const u=a.map((v,j)=>v-centre[j]), v=b.map((value,j)=>value-centre[j]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const d=Math.hypot(...n) || 1;
   const normal=n.map(value=>value/d);
   raw.push(...centre,...normal,...a,...normal,...b,...normal);
  }
 }
 for (const [index,bush] of bushes.entries()) {
  for (let i=0;i<126;i++) {
   const seed=index*149+i, angle=i*2.399+index*.53;
   const ring=Math.sqrt(random(seed,1))*.84;
   const p=[
    bush.x+Math.cos(angle)*bush.r*ring,
    y+bush.h*(.12+.80*Math.pow(1-ring,.60)*random(seed,2)),
    bush.z+Math.sin(angle)*bush.r*ring
   ];
   addLeaf(foliage[(i+index)%3],p,angle,.11+.18*random(seed,3),.024+.04*random(seed,4),.025+.12*random(seed,5));
  }
 }
 for (let i=0;i<54;i++) {
  const z=43.05+2.55*random(i,11), x=50.45+2.77*random(i,12);
  if (!inGrass(x,z)) continue;
  const h=.12+.19*random(i,13);
  crops.push([x,z]);
  for (let leaf=0;leaf<7;leaf++) {
   addLeaf(foliage[leaf%3],[x,y+.012,z],leaf*2.399+i,.15+.16*random(i,leaf+20),.035+.032*random(i,leaf+30),h);
  }
 }
 const meshIds=[];
 for (const [i,raw] of foliage.entries()) {
  if (!raw.length) continue;
  const id='HOPE-PHOTO-RT03-UNDERGROWTH-'+i;
  const mesh=scene.pushRuntimeMesh(id,'trees',palette[i],1,raw,false,false);
  Object.assign(mesh,{v8Material:5,v13Tree:true,v14Tree:true,v13TreeRole:'foliage'});
  meshIds.push(id);
 }
 // In WA0031 the low growth beneath the west entrance tree reaches the
 // ground beside the blue post. Keep it behind the open walking edge.
 const campusGround=scene.meshes.find(mesh=>mesh.id==='site-P_CAMPUS'&&!mesh.hidden);
 const entrance=[];
 const x=46.42,z=43.96;
 if (campusGround) {
  const ground=campusGround.raw[1];
  const underTree=(x,z)=>x>=45.25&&x<=47.58&&z>=43.02&&z<=44.92;
  for(let i=0;i<175;i++){
   const angle=i*2.39996, radius=Math.sqrt(random(i,34))*.87;
   const px=x+radius*Math.cos(angle)*1.07;
   const pz=z+radius*Math.sin(angle)*.87;
   const py=ground+.018+(1-radius*.52)*random(i,35)*1.50;
   addLeaf(entrance,[px,py,pz],angle,.16+.23*random(i,36),.048+.052*random(i,37),.08+.19*random(i,38),underTree);
  }
 }
 let gateUndergrowth=null;
 if(entrance.length){
  const mesh=scene.pushRuntimeMesh('HOPE-PHOTO-GARDEN-ENTRANCE-LOW-FOLIAGE','trees','#426737',1,entrance,false,false);
  Object.assign(mesh,{v8Material:5,v13Tree:true,v14Tree:true,v13TreeRole:'foliage'});
  gateUndergrowth={source:'wa27_0031',mesh:mesh.id,tree:'GARDEN-GATE-WEST'};
 }
 root.hopePhotoRT03Planting={sources:['oct26_garden','wa27_0028','wa27_0031'],bushes,crops,meshIds,gateUndergrowth};
 scene.refresh?.();
})(window);
