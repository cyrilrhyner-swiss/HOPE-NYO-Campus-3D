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

 function sampledConcrete(grain,base,repeat) {
  const color=base.map(value=>value/255);
  return {material:52,color,mean:color,width:64,repeat,buildPixels(){
   const source=atob(grain),size=64,pixels=new Uint8Array(size*size*3);
   const mirror=i=>i<32?i:63-i;
   for(let z=0;z<size;z++) for(let x=0;x<size;x++) {
    const a=source.charCodeAt(mirror(z)*32+mirror(x));
    const b=source.charCodeAt(mirror((x+17)%size)*32+mirror((z+29)%size));
    const scale=(.73*a+.27*b)/128,offset=3*(z*size+x);
    for(let c=0;c<3;c++) pixels[offset+c]=Math.round(base[c]*scale);
   }
   return pixels;
  }};
 }

 function rampFinish(lawnY) {
  const ramp=find('HOPE-PHOTO-T02-CONCRETE-ENTRY-APPROACH');
  if(!ramp) return null;
  // Rectified 32×32 luminance from WA0116, inside the concrete surface:
  // source quad [1762,1405], [1740,1436], [1852,1474], [1874,1442].
  // Remove the photographed shade level so scene lighting still supplies it.
  const grain='gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
  const finish=sampledConcrete(grain,[154,128,103],.78);
  ramp.col=finish.color;
  ramp.hopeGroundFinish=finish;

  // Both entrance photos show short grass holding to the two concrete
  // edges, with the worn toe and the walking surface kept clear.
  const [x0,,z0,x1,,z1]=bounds(ramp),raw=[];
  const random=(i,k)=>(1+Math.sin(i*8.61+k*2.43))*.5;
  const y=lawnY+.016;
  for(const side of [-1,1]) for(let i=0;i<30;i++) {
   const progress=(i+.24+.49*random(i,side))/30;
   if(i%7===4&&progress<.75) continue;
   const x=x0+.16+(x1-x0-.30)*progress;
   const edge=side<0?z0:z1;
   const offset=.027+.054*random(i,side+4)*progress;
   for(let j=0;j<3;j++) {
    const stem=x+(j-1)*.016,z=edge+side*(offset+j*.012);
    const height=.025+.048*random(i,j+side)*(.54+.46*progress);
    const a=[stem-.006,y,z],b=[stem+.006,y,z];
    const tip=[stem+(random(i,j+4)-.5)*.037,y+height,z+side*(.008+.018*random(i,j))];
    const dz=tip[2]-z,normal=[0,Math.abs(dz)/Math.hypot(height,dz),-side*height/Math.hypot(height,dz)];
    for(const point of side>0?[b,a,tip]:[a,b,tip]) raw.push(...point,...normal);
   }
  }
  const grass=scene.pushRuntimeMesh('HOPE-PHOTO-T02-RAMP-EDGE-GRASS','landscape','#5f7342',1,raw,false,false);
  grass.v8Material=5;
  return {sources:['t02','p_0520_0099'],rampId:ramp.id,edgeId:grass.id};
 }

 function porchEntry(lawnY) {
  const floor=find('EX-toilet-garden-V22-PORCH-FLOOR');
  const foundation=find('EX-toilet-gardenfoundation');
  if(!floor||!foundation) return null;
  const wingEnd=bounds(piers[0])[5];
  const screenEnd=Array.from(piers[1].raw).reduce((nearest,value,i)=>
   i%6===2&&value>wingEnd+.1?Math.min(nearest,value):nearest,Infinity);
  const openingWidth=screenEnd-wingEnd;
  if(!(openingWidth>.3&&openingWidth<.6)) return null;

  // WA0116 shows the pale porch floor finishing at the front of the
  // raised plinth, and a loose stone below that step beside the container.
  // Both details use the photographed open porch, separate from the ramp.
  const porch=bounds(floor),front=bounds(foundation)[0],top=porch[4];
  const threshold=scene.boxRaw(front,porch[1],wingEnd,porch[0]+.008,top,screenEnd);
  const thresholdMesh=scene.pushRuntimeMesh('HOPE-PHOTO-T02-PORCH-THRESHOLD','existing','#a2957d',1,threshold,false,false);
  thresholdMesh.col=Array.from(floor.col);
  thresholdMesh.v8Material=floor.v8Material;
  const z=(wingEnd+screenEnd)*.5,half=openingWidth*.47;
  const stoneTop=top-.073;
  const outline=[
   [front-.026,z-half*.65,.014],[front-.047,z+half*.68,.004],
   [front-.174,z+half,.009],[front-.378,z+half*.83,.015],
   [front-.446,z+half*.38,.023],[front-.414,z-half*.63,.01],
   [front-.317,z-half,.007],[front-.107,z-half*.91,.011]
  ];
  const stone=[],hub=[front-.212,stoneTop,z];
  for(let i=0;i<outline.length;i++) {
   const j=(i+1)%outline.length;
   const [x0,z0,wear0]=outline[i],[x1,z1,wear1]=outline[j];
   const a=[x0,stoneTop-wear0,z0],b=[x1,stoneTop-wear1,z1];
   const ax=a[0]-hub[0],ay=a[1]-hub[1],az=a[2]-hub[2];
   const bx=b[0]-hub[0],by=b[1]-hub[1],bz=b[2]-hub[2];
   const n=[by*az-bz*ay,bz*ax-bx*az,bx*ay-by*ax];
   const size=Math.hypot(...n);
   const normal=n.map(v=>v/size);
   stone.push(...hub,...normal,...b,...normal,...a,...normal);
   const dx=x1-x0,dz=z1-z0,length=Math.hypot(dx,dz);
   scene.addQuad(stone,a,b,[x1,lawnY-.006,z1],[x0,lawnY-.006,z0],[dz/length,0,-dx/length]);
  }
  const step=scene.pushRuntimeMesh('HOPE-PHOTO-T02-PORCH-STEPPING-STONE','existing','#af9670',1,stone,false,false);
  step.v8Material=floor.v8Material;
  // Separate details of the WA0116 photo. The porch and its sill share
  // one worn finish; the loose stone has its own coarser grain.
  // Rectified source quads in message pixels:
  // porch [971,1376] [1059,1351] [1134,1390] [1019,1434],
  // stone [1085,1660] [1168,1649] [1209,1686] [1131,1718].
  const porchGrain='gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
  const stoneGrain='gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
  const shared=sampledConcrete(porchGrain,[145,111,79],.70);
  for(const mesh of [floor,thresholdMesh]) mesh.hopeGroundFinish=shared;
  step.hopeGroundFinish=sampledConcrete(stoneGrain,[164,126,94],.56);
  for(const mesh of [thresholdMesh,step]) {mesh.v11Toilet=true;mesh.v22GardenToilet=true;}
  return {sources:['t02','p_0520_0099'],threshold:thresholdMesh.id,stone:step.id,
   opening:[wingEnd,screenEnd],foundationFront:front};
 }

 function softenSoilMargin(soil,lawnY) {
  const core=[],edge=[];
  const source=soil.raw;
  const yardY=bounds(soil)[1];
  function triangle(target,a,b,c) {
   const ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
   const cross=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
   const length=Math.hypot(...cross);
   if(length<1e-8) return;
   const sign=cross[1]<0?-1:1,normal=cross.map(n=>n*sign/length);
   for(const p of sign<0?[a,c,b]:[a,b,c]) target.push(...p,...normal);
  }

  // WA0116 and WA0118 show a broken, low turf edge around the packed
  // soil. Refine only the edge of each existing fan. Its footprint and
  // walking level still come from the previous photo-adjusted geometry.
  for(let i=0;i<source.length;i+=18) {
   const [center,start,end]=[0,6,12].map(j=>Array.from(source.slice(i+j,i+j+3)));
   const narrow=center[1]>yardY+.0004;
   const pieces=Math.ceil(Math.hypot(end[0]-start[0],end[2]-start[2])/.32);
   function section(t) {
    const [x,y,z]=start.map((v,j)=>v+(end[j]-v)*t);
    const wave=Math.sin(Math.PI*t)*(.5+.32*Math.sin(x*11.7+z*17.1)+.18*Math.cos(x*23.3-z*13.2));
    const inset=wave*(narrow?.23:.09);
    const inner=inset+(narrow?.23:.08)+wave*(narrow?.12:.039);
    // Keep the shoulders inside the existing plan and let their outer
    // vertices touch the turf closely enough for the low blades to show.
    const at=(f,h)=>[x+(center[0]-x)*f,h,z+(center[2]-z)*f];
    return [at(inner,y),at(inset,lawnY+.003)];
   }
   let [inside,outside]=section(0);
   for(let j=1;j<=pieces;j++) {
    const [nextInside,nextOutside]=section(j/pieces);
    triangle(core,center,inside,nextInside);
    triangle(edge,inside,outside,nextOutside);
    triangle(edge,inside,nextOutside,nextInside);
    inside=nextInside;
    outside=nextOutside;
   }
  }
  if(!core.length||!edge.length) return null;
  replace(soil,core);
  const finish=scene.pushRuntimeMesh('HOPE-PHOTO-T02-WORN-SOIL-MARGIN',soil.cat,'#a29368',1,edge,false,false);
  finish.v8Material=soil.v8Material;
  return finish.id;
 }

 function grounds() {
  const soil=find('V22-T02-GROUND-BARE-EARTH-ENTRY-AND-FOOTPATH');
  const grass=find('V22-T02-GROUND-GRASS-AROUND-PLINTH-AND-LIDS');
  const pad=find('EX-toilet-garden-V18-ACCESS-COVER-BASE');
  const axis=root.hopeT02Mirror?.axis;
  if(!soil||!grass||!pad||!Number.isFinite(axis)) return null;
  const reflectX=x=>2*axis-x;
  const soilBounds=bounds(soil);
  // The building was mirrored in the model. May WA0116 and WA0118 put
  // the worn earth on the side with the doors, opposite the grassy lids.
  if((soilBounds[0]+soilBounds[3])/2>axis) {
   const moved=Array.from(soil.raw);
   for(let i=0;i<moved.length;i+=6) moved[i]=reflectX(moved[i]);
   replace(soil,moved);
  }
  const lawn=bounds(grass);
  const marginId=softenSoilMargin(soil,lawn[4]);
  const dirt=bounds(soil);
  const slab=bounds(pad);

  function contains(mesh,x,z) {
   const r=mesh.raw;
   for(let i=0;i<r.length;i+=18) {
    const ax=r[i],az=r[i+2],bx=r[i+6],bz=r[i+8],cx=r[i+12],cz=r[i+14];
    const area=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
    if(Math.abs(area)<1e-10) continue;
    const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/area;
    const v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/area;
    if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7) return true;
   }
   return false;
  }
  const onDirt=(x,z)=>x>=dirt[0]&&x<=dirt[3]&&z>=dirt[2]&&z<=dirt[5]&&contains(soil,x,z);
  const onPad=(x,z)=>x>slab[0]-.035&&x<slab[3]+.035&&z>slab[2]-.035&&z<slab[5]+.035;

  // The local grass itself stays in place. Reuse blades displaced by the
  // entrance dirt on the newly exposed turf, clear of the concrete pad.
  let movedBlades=0,removedBlades=0;
  const blades=scene.meshes.filter(o=>!o.hidden&&/^V23-T02-GRASS-BLADES-[0-2]$/.test(o.id));
  const bladeSize=54; // Two lower triangles and a tip, with five unique vertices.
  const bladeVertices=[0,6,12,30,48];
  for(const mesh of blades) {
   const source=mesh.raw;
   if(!source.length||source.length%bladeSize) continue;
   const retained=[];
   for(let i=0;i<source.length;i+=bladeSize) {
    if(!bladeVertices.some(j=>onDirt(source[i+j],source[i+j+2]))) {
     for(let j=i;j<i+bladeSize;j++) retained.push(source[j]);
     continue;
    }
    if(bladeVertices.every(j=>{
     const x=source[i+j],z=source[i+j+2];
     const target=reflectX(x);
     return onDirt(x,z)&&contains(grass,target,z)&&!onDirt(target,z)&&!onPad(target,z);
    })) {
     for(let j=i;j<i+bladeSize;j+=18) for(const offset of [0,12,6]) {
      const k=j+offset;
      retained.push(reflectX(source[k]),source[k+1],source[k+2],-source[k+3],source[k+4],source[k+5]);
     }
     movedBlades++;
    } else removedBlades++;
   }
   scene.replaceMesh(mesh,retained);
   delete mesh.pickBounds;
  }

  // The fixed surround bears on the lawn in WA0102, WA0112 and WA0114.
  // Close the gap underneath, leaving the two movable lids at their old Y.
  if(slab[1]>lawn[4]&&[slab[0],slab[3]].every(x=>[slab[2],slab[5]].every(z=>contains(grass,x,z)))) {
   const grounded=Array.from(pad.raw);
   for(let i=1;i<grounded.length;i+=6) if(Math.abs(grounded[i]-slab[1])<1e-5) grounded[i]=lawn[4]-.004;
   replace(pad,grounded);
  }
  return {sources:['t02','p_0520_0099','p_0520_0102','p_0520_0112','p_0520_0114','p_0520_0118','wa27_0030'],
   soilId:soil.id,marginId,grassId:grass.id,padId:pad.id,movedBlades,removedBlades,
   padBottom:bounds(pad)[1],lawnHeight:lawn[4],yardHeight:soilBounds[1]};
 }

 function coverFinish(ground) {
  const pad=find(ground.padId);
  const covers=root.hopeV50T02Covers?.getTargets();
  if(!pad||covers?.length!==2) return null;
  const lids=covers.flatMap(({closedMeshId,openMeshId})=>[find(closedMeshId),find(openMeshId)]);
  if(lids.some(o=>!o)) return null;

  const [wallX,bottom,z0,frontX,top,z1]=bounds(pad);
  const faces=[],edge=[],shoulders=[];
  // WA0102, WA0114 and WA0030 show wear around both free corners.
  // Keep the slab's depth, bearing plane and wall contact. Relieve just
  // the exposed edge, including the upper corners beside the lid ends.
  const profile=[
   [wallX,z0,0,0,0],
   [frontX-.053,z0,0,.018,.017],
   [frontX-.018,z0+.009,-.009,.014,.027],
   [frontX,z0+.041,-.019,.011,.019],
   [frontX,z1-.051,-.018,-.012,.023],
   [frontX-.016,z1-.014,-.013,-.015,.030],
   [frontX-.057,z1,0,-.017,.021],
   [wallX,z1,0,0,0]
  ];
  const base=profile.map(([x,z])=>[x,bottom,z]);
  const rim=profile.map(([x,z,,,drop])=>[x,top-drop,z]);
  const cap=profile.map(([x,z,dx,dz])=>[x+dx,top,z+dz]);
  const triangle=(raw,a,b,c,normal)=>raw.push(...a,...normal,...b,...normal,...c,...normal);
  function shoulder(a,b,c) {
   const u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i]);
   const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
   const length=Math.hypot(...n);
   if(length<1e-10) return;
   const sign=n[1]<0?-1:1;
   triangle(shoulders,a,b,c,n.map(value=>sign*value/length));
  }
  for(let i=0;i<base.length;i++) {
   const j=(i+1)%base.length;
   const dx=base[j][0]-base[i][0],dz=base[j][2]-base[i][2];
   const length=Math.hypot(dx,dz),normal=[dz/length,0,-dx/length];
   scene.addQuad(edge,base[i],base[j],rim[j],rim[i],normal);
   shoulder(rim[i],rim[j],cap[j]);
   shoulder(rim[i],cap[j],cap[i]);
   if(i>0&&j!==0) {
    triangle(faces,cap[0],cap[j],cap[i],[0,1,0]);
    triangle(faces,base[0],base[i],base[j],[0,-1,0]);
   }
  }

  // WA0112 shows fine sandy grain on the trowelled face. Rectify an
  // unoccluded piece of the fixed apron and remove its broad exposure:
  // [878,1594], [1167,1498], [1254,1538], [963,1651] in the original.
  const grain='gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
  const finish=sampledConcrete(grain,[172,150,121],1.18);
  for(const o of [pad,...lids]) {
   o.col=finish.color;
   o.hopeGroundFinish=finish;
  }

  // WA0102 and WA0114 show the outer edge darker and rougher than the top.
  const apronEdge=scene.pushRuntimeMesh('HOPE-PHOTO-T02-COVER-SURROUND-EDGE',pad.cat,
   '#756754',pad.alpha,edge,false,pad.photoOnly);
  apronEdge.v8Material=21;
  apronEdge.v11Toilet=pad.v11Toilet;
  apronEdge.v18Sanitation=pad.v18Sanitation;
  const eased=scene.pushRuntimeMesh('HOPE-PHOTO-T02-COVER-WORN-RIM',pad.cat,
   '#95816a',pad.alpha,shoulders,false,pad.photoOnly);
  eased.v8Material=21;
  eased.v11Toilet=pad.v11Toilet;
  eased.v18Sanitation=pad.v18Sanitation;
  replace(apronEdge,edge);
  replace(eased,shoulders);
  replace(pad,faces);

  const loops=scene.meshes.filter(o=>/^(?:EX-toilet-garden-V18-LID-[12]-LIFT-HANDLE-|V50-T02-OPEN-HANDLE-[12]-)/.test(o.id));
  const rust=[.39,.28,.19];
  for(const loop of loops) loop.col=rust.slice();
  return {sources:['p_0520_0102','p_0520_0112','p_0520_0114','wa27_0030'],
   edgeId:apronEdge.id,rimId:eased.id,lids:lids.map(o=>o.id),loops:loops.map(o=>o.id)};
 }

 function roofJunction() {
  const soffit=find('EX-toilet-garden-V11-CORRUGATED-SOFFIT');
  const endWalls=['ENTRY','BLANK'].map(name=>garden('MASONRY-'+name+'-END-SLOPE'));
  if(!soffit||!endWalls.every(Boolean)) return null;
  const [px,py,pz,nx,ny,nz]=soffit.raw;
  if(ny>-.8) return null;
  const targetY=(x,z)=>py-(nx*(x-px)+nz*(z-pz))/ny-.001;
  const long=sideWalls.map(o=>({o,b:bounds(o)}));
  const ends=endWalls.map(o=>({o,b:bounds(o)}));
  const [x0,,z0,x1,,z1]=bounds(soffit);
  const underSoffit=({b:[a,,c,d,,f]})=>a>=x0&&d<=x1&&c>=z0&&f<=z1;
  if(![...long,...ends].every(underSoffit) ||
   !long.every(({b})=>targetY(b[3],b[5])-b[4]>.005) ||
   !ends.every(({b})=>targetY(b[0],b[2])-b[4]>.005&&targetY(b[3],b[5])-b[1]>.005)) return null;

  const mint=[],masonry=[];
  const nTop=[-nx,-ny,-nz];
  function head(b,lowY,paintSides) {
   const [a,,c,d,,f]=b;
   const raw=scene.boxRaw(a,0,c,d,1,f);
   for(let i=0;i<raw.length;i+=18) {
    const normalY=raw[i+4];
    if(normalY<-.99) continue;
    const material=paintSides&&Math.abs(raw[i+5])<.99?masonry:mint;
    for(let j=i;j<i+18;j+=6) {
     const x=raw[j],z=raw[j+2];
     const top=raw[j+1]>.5;
     material.push(x,top?targetY(x,z):lowY(z),z,...(normalY>.99?nTop:raw.slice(j+3,j+6)));
    }
   }
  }
  // The May entrance and blank-end views both show the finished walls rising
  // to the retained soffit. Match the real roof plane along the four core
  // edges, leaving the fascia, vent openings and exposed steel in place.
  for(const {b} of long) head(b,()=>b[4],false);
  for(const {b} of ends) {
   const low=z=>b[4]+(b[1]-b[4])*(z-b[2])/(b[5]-b[2]);
   head(b,low,true);
  }
  const pieces=[
   ['MINT',mint,long[0].o],['BRICK',masonry,ends[0].o]
  ].map(([kind,raw,source])=>{
   const upper=scene.pushRuntimeMesh('HOPE-PHOTO-T02-ROOF-JOIN-'+kind,source.cat,'#ffffff',1,raw,false,false);
   upper.col=Array.from(source.col);
   upper.v8Material=source.v8Material;
   upper.v11Toilet=true;
   upper.v22GardenToilet=true;
   replace(upper,raw);
   return upper.id;
  });
  return {sources:['t02','p_0520_0099','p_0520_0114','wa27_0030'],soffit:soffit.id,pieces};
 }

 const ground=grounds();
 root.hopePhotoT02Exterior={sources:['t02','p_0520_0099','p_0520_0102','p_0520_0112','p_0520_0114','p_0520_0118'],
  geometry:{ventOpening:[lo,low,hi,high],ventRecess:.014,doorOpening:[left,right],
   paintedFootHeight:.135,vesselCenter:center},
  grounds:ground,porchEntry:ground&&porchEntry(ground.lawnHeight),rampFinish:ground&&rampFinish(ground.lawnHeight),
  coverFinish:ground&&coverFinish(ground),roofJunction:roofJunction(),
  limits:'Vent size, reveal depth and paint height are photo estimates. The loose container position represents the entrance photograph in which it appears.'};
 scene.refresh();
})(window);
