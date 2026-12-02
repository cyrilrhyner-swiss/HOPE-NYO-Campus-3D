/* Block A exterior details anchored to the existing walkway, wall and office slab. */
(function (root) {
 'use strict';
 if (root.hopePhotoFinalBlockA) return;
 const scene=root.hopePhotoCorrectionScene;
 if (!scene) return;
 const find=id=>scene.meshes.find(mesh=>mesh.id===id&&!mesh.hidden&&mesh.raw?.length);
 const walk=find('V12-A-OPPOSITE-CONCRETE-WALK');
 const wall=find('EX-Awall');
 const porch=find('EX-A-V11-TEACHERROOM-PORCH-FLOOR');
 const veranda=find('EX-Averanda_floor');
 const ground=find('site-P_CAMPUS');
 const steps=[0,1,2].map(i=>find('V12-A-DOOR-THRESHOLD-LANDING-'+i));
 const reveals=[0,1,2].map(i=>find('EX-A-V11-REAR-DOOR-'+i+'-WALL-REVEALS'));
 if (!walk||!wall||!porch||!veranda||!ground||steps.some(step=>!step)||reveals.some(reveal=>!reveal)) return;

 function bounds(mesh) {
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<mesh.raw.length;i+=6) for(let axis=0;axis<3;axis++) {
   lo[axis]=Math.min(lo[axis],mesh.raw[i+axis]);
   hi[axis]=Math.max(hi[axis],mesh.raw[i+axis]);
  }
  return {lo,hi};
 }

 const walkBox=bounds(walk),wallBox=bounds(wall);
 const porchBox=bounds(porch),verandaBox=bounds(veranda),groundY=bounds(ground).hi[1];
 const doorGaps=reveals.map(reveal=>{const b=bounds(reveal);return [b.lo[2],b.hi[2]];});
 const accessGaps=steps.map(step=>{const b=bounds(step);return [b.lo[2]-.10,b.hi[2]+.10];});
 if (Math.abs(walkBox.hi[0]-walkBox.lo[0]-.70)>.005||
     Math.abs(walkBox.lo[0]-wallBox.hi[0])>.02||
     wallBox.hi[2]-wallBox.lo[2]<20||Math.abs(groundY+.17)>.01||
     doorGaps.some(([lo,hi],i)=>hi-lo<.7||hi-lo>1.2||(i>0&&lo<doorGaps[i-1][1]))) return;

 const created=[];
 function add(id,raw,color,material,category='existing') {
  const mesh=scene.pushRuntimeMesh(id,category,color,1,raw,false,false);
  mesh.v8Material=material;
  mesh.v14Building='A';
  mesh.hopePhotoFinalBlockA=true;
  created.push(id);
  return mesh;
 }

 // The high part of the dark skirt stops at each blue door opening.
 const skirt=[],skirtX=wallBox.hi[0]+.014;
 const edges=[wallBox.lo[2],...doorGaps.flat(),wallBox.hi[2]];
 for(let i=0;i<edges.length-1;i+=2) {
  const [a,b]=[edges[i],edges[i+1]];
  scene.addQuad(skirt,[skirtX,.08,a],[skirtX,.245,a],[skirtX,.245,b],[skirtX,.08,b],[1,0,0]);
 }
 const foundation=find('EX-Afoundation'),floor=find('EX-Afloor');
 const thresholds=reveals.map((_,i)=>scene.meshes.find(mesh=>
  mesh.id==='EX-A-V11-REAR-DOOR-'+i+'-WALL-LEAF-closed-LOWER-PANEL'&&mesh.raw?.length));
 if(foundation&&floor&&thresholds.every(Boolean)){
  // The lower plinth in aRear and May 0066/0069 follows the face of the
  // projecting foundation and stays dark directly below the door leaves.
  const base=bounds(foundation),toe=base.hi[0]+.001;
  const sidewalk=walkBox.hi[1],wallStart=wallBox.lo[2],wallEnd=wallBox.hi[2];
  const cap=base.hi[1]+.001;
  scene.addQuad(skirt,[toe,sidewalk,wallStart],[toe,cap,wallStart],[toe,cap,wallEnd],[toe,sidewalk,wallEnd],[1,0,0]);
  scene.addQuad(skirt,[skirtX,cap,wallStart],[skirtX,cap,wallEnd],[toe,cap,wallEnd],[toe,cap,wallStart],[0,1,0]);

  // A low finished sill meets the existing floor and the foot of the door.
  // The outer face is behind the concrete tread and below the leaf swing.
  const inner=bounds(floor).hi[0];
  thresholds.forEach((leaf,i)=>{
   const leafBox=bounds(leaf),outer=leafBox.hi[0],top=leafBox.lo[1];
   const [start,end]=doorGaps[i];
   scene.addQuad(skirt,[outer,cap,start],[outer,top,start],[outer,top,end],[outer,cap,end],[1,0,0]);
   scene.addQuad(skirt,[inner,top,start],[inner,top,end],[outer,top,end],[outer,top,start],[0,1,0]);
  });
 }
 add('EX-A-HOPE-PHOTO-REAR-SKIRT',skirt,'#302f29',2);

 // The hedge tracks the existing concrete edge, with clear gaps for the three paths.
 const edgeX=walkBox.hi[0],startZ=accessGaps[0][1],endZ=wallBox.hi[2]-1.26;
 const lawnZ=[startZ,startZ+1.15,14.1,17.7,20.2,23.9,27.6,30.9,34.1,endZ];
 const turf=[];
 function grassRow(z,i) {
  const endpoint=i===0||i===lawnZ.length-1;
  const farX=edgeX+(endpoint?1.35:2.15+.18*Math.sin(i*1.61));
  return [[edgeX+.006,groundY+.026,z],[edgeX+.67,groundY+(endpoint?.032:.066),z],[farX,groundY+.005,z]];
 }
 for(let i=0;i<lawnZ.length-1;i++) {
  const a=grassRow(lawnZ[i],i),b=grassRow(lawnZ[i+1],i+1);
  for(let j=0;j<2;j++) scene.addQuad(turf,a[j],b[j],b[j+1],a[j+1],[0,1,0]);
 }
 add('EX-A-HOPE-PHOTO-REAR-LAWN',turf,'#6e8b47',28,'details');

 const bushes=[[],[],[]],plants=[];
 for(let i=0;startZ+.19+i*.30<endZ-.16;i++) {
  const z=startZ+.19+i*.30;
  const radius=.14+.04*(.5+.5*Math.sin(i*3.21));
  if(accessGaps.some(([lo,hi])=>z+radius>=lo&&z-radius<=hi)) continue;
  const x=edgeX+.26+.036*Math.sin(i*2.51);
  const bottom=groundY+.043,height=.14+.06*(.5+.5*Math.sin(i*1.47));
  const raw=bushes[i%3],top=[x+.022,bottom+height,z];
  const ring=Array.from({length:8},(_,j)=>{
   const angle=j*Math.PI/4,spread=radius*(.93+.12*Math.sin(i*1.25+j*4));
   return [x+spread*Math.cos(angle),bottom+height*.47,z+spread*Math.sin(angle)];
  });
  for(let j=0;j<ring.length;j++) {
   const a=ring[j],b=ring[(j+1)%ring.length],angle=(j+.5)*Math.PI/4;
   const nx=Math.cos(angle),nz=Math.sin(angle),n=[nx*.55,.834,nz*.55];
   raw.push(...top,...n,...b,...n,...a,...n);
   const baseA=[x+(a[0]-x)*.72,bottom,z+(a[2]-z)*.72];
   const baseB=[x+(b[0]-x)*.72,bottom,z+(b[2]-z)*.72];
   scene.addQuad(raw,a,b,baseB,baseA,[nx,0,nz]);
  }
  plants.push([x,z,radius]);
 }
 ['#9aab4e','#879b40','#788c38'].forEach((color,i)=>{
  if (!bushes[i].length) return;
  const mesh=add('EX-A-HOPE-PHOTO-REAR-HEDGE-'+i,bushes[i],color,5,'details');
  mesh.v9Planting=true;
 });

 // May 0049, 0053 and 0070 look along the tank-side wall. The office
 // apron ends flush with its pier and projects into the courtyard. Along
 // the wall there is only the narrow, lower concrete walk.
 const plan=find('site-P_SLAB-HOPE-PHOTO-RETAINED')||find('site-P_SLAB-V30-RETAINED');
 const frontX=verandaBox.lo[0],innerX=porchBox.lo[0],nearZ=verandaBox.hi[2];
 const porchZ=porchBox.lo[2],officeEndZ=wallBox.hi[2];
 const frontY=verandaBox.hi[1],porchY=porchBox.hi[1];
 function topTriangle(raw,a,b,c){
  const ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
  const normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
  if(normal[1]<0){topTriangle(raw,a,c,b);return;}
  const length=Math.hypot(...normal);
  if(length===0)return;
  const unit=normal.map(v=>v/length);
  raw.push(...a,...unit,...b,...unit,...c,...unit);
 }

 // The front and oblique photos show a single broad approach for the
 // adjoining doors and a separate, narrower one at the Baby classroom.
 function fitCourtyardApproaches(){
  const mesh=find('EX-A-V25-VERANDA-ACCESS-APRONS');
  const nosing=find('EX-Averanda_nosing');
  const entrances=[0,1,2].map(i=>find('EX-A-V21-FRONT-DOOR-'+i+'-MINT-REVEALS'));
  if(!mesh||!nosing||!foundation||!scene.clipPolygon||entrances.some(door=>!door))return null;

  const slab=bounds(mesh);
  let outerLevel=-Infinity;
  for(let i=0;i<mesh.raw.length;i+=6){
   if(Math.abs(mesh.raw[i]-slab.lo[0])<.001&&mesh.raw[i+4]>.9){
    outerLevel=Math.max(outerLevel,mesh.raw[i+1]);
   }
  }
  if(!Number.isFinite(outerLevel)||slab.lo[0]>=frontX||slab.hi[0]<frontX)return null;

  const cap=bounds(foundation),headX=cap.lo[0],headY=cap.hi[1];
  if(headX<=frontX||headX>=verandaBox.hi[0]||headY<=frontY||
   entrances.some(door=>Math.abs(bounds(door).lo[1]-headY)>.002))return null;
  const raw=[],approaches=[];
  for(const doors of [[entrances[0],entrances[1]],[entrances[2]]]){
   const sides=doors.map(bounds);
   const near=Math.min(...sides.map(door=>door.lo[2]));
   const far=Math.max(...sides.map(door=>door.hi[2]));
   const projection=slab.lo[0];
   // Keep the inherited flare and X/height anchors. Use the reveals only
   // to place each approach and distinguish the different widths.
   const shoulder=.15,flare=.25;
   const top=[[frontX,frontY,near-shoulder],
    [projection,outerLevel,near-shoulder-flare],
    [projection,outerLevel,far+shoulder+flare],
    [frontX,frontY,far+shoulder]];
   const low=top.map(([x,,z])=>[x,groundY,z]);
   topTriangle(raw,top[0],top[1],top[2]);
   topTriangle(raw,top[0],top[2],top[3]);
   scene.addQuad(raw,low[3],low[2],low[1],low[0],[0,-1,0]);
   top.slice(0,3).forEach((p,i)=>{
    const j=(i+1)%top.length,q=top[j];
    const dx=q[0]-p[0],dz=q[2]-p[2],length=Math.hypot(dx,dz);
    scene.addQuad(raw,p,low[i],low[j],q,[-dz/length,0,dx/length]);
   });
   // May WA0053 and WA0090 show the raised cheeks from opposite ends.
   // Each slope continues over the walkway up to the threshold. The
   // foundation already supplies the level cap from here into the reveals.
   const z0=top[0][2],z1=top[3][2],h0=[headX,headY,z0],h1=[headX,headY,z1];
   topTriangle(raw,top[0],h0,h1);topTriangle(raw,top[0],h1,top[3]);
   raw.push(...top[0],0,0,-1,...h0,0,0,-1,headX,frontY,z0,0,0,-1);
   raw.push(...top[3],0,0,1,headX,frontY,z1,0,0,1,...h1,0,0,1);
   approaches.push({doors:doors.map(door=>door.id),top,head:[h0,h1]});
  }
  // Both the slab and its overlapping narrow nosing have a flat top.
  // Remove only the top faces below the covered part of each approach.
  for(const surface of [veranda,nosing]){
   const kept=[];
   for(let i=0;i<surface.raw.length;i+=18){
    const tri=[0,6,12].map(offset=>Array.from(surface.raw.slice(i+offset,i+offset+6)));
    if(!tri.every(p=>Math.abs(p[1]-frontY)<.0001)){kept.push(...tri.flat());continue;}
    let pieces=[tri];
    for(const {head} of approaches){
     const planes=[[2,head[0][2],true],[2,head[1][2],false],[0,headX,false]];
     pieces=pieces.flatMap(p=>scene.clipPolygon(p,planes).outside);
    }
    for(const p of pieces)for(let j=1;j+1<p.length;j++){
     const [a,b,c]=[p[0],p[j],p[j+1]];
     const area=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
     if(Math.abs(area)>1e-8)kept.push(...a,...b,...c);
    }
   }
   scene.replaceMesh(surface,kept);delete surface.pickBounds;
  }
  scene.replaceMesh(mesh,raw);
  delete mesh.pickBounds;
  return {mesh:mesh.id,sources:['a','oct26_a_overview','oct26_a_corner','p_0520_0053','p_0520_0090'],approaches};
 }
 const courtyardApproaches=fitCourtyardApproaches();

 const outerNear=[frontX,frontY,nearZ],outerPorch=[frontX,frontY,porchZ],outerEnd=[frontX,frontY,officeEndZ];
 const innerNear=[innerX,frontY,nearZ],innerPorch=[innerX,porchY,porchZ],innerEnd=[innerX,porchY,officeEndZ];
 const apronRaw=[];
 // The short return joins the existing veranda level at one end and the
 // recessed porch at the other. Neither doorway acquires a raised lip.
 topTriangle(apronRaw,outerNear,outerPorch,innerNear);
 topTriangle(apronRaw,innerNear,outerPorch,innerPorch);
 topTriangle(apronRaw,outerPorch,outerEnd,innerEnd);
 topTriangle(apronRaw,outerPorch,innerEnd,innerPorch);
 scene.addQuad(apronRaw,[frontX,groundY,nearZ],[frontX,groundY,officeEndZ],outerEnd,outerNear,[-1,0,0]);
 scene.addQuad(apronRaw,[frontX,groundY,officeEndZ],[innerX,groundY,officeEndZ],innerEnd,outerEnd,[0,0,1]);
 add('EX-A-HOPE-PHOTO-OFFICE-APRON',apronRaw,'#a79980',21);
 const apron={x:[frontX,innerX],z:[nearZ,officeEndZ],levels:[frontY,porchY]};
 if(plan){
  // Recover the two plan triangles along the end wall and connect their
  // free end to the existing opposite walk. Both existing levels are used.
  const side=[];
  for(let i=0;i<plan.raw.length;i+=18){
   const tri=[0,6,12].map(j=>Array.from(plan.raw.slice(i+j,i+j+3)));
   if(tri.every(p=>p[2]>=officeEndZ-.003&&p[2]<=officeEndZ+1.05&&p[0]>=frontX-.06)&&tri.some(p=>p[2]>officeEndZ+.2))side.push(...tri);
  }
  if(side.length){
   const joinX=Math.max(...side.map(p=>p[0])),outsideZ=Math.max(...side.map(p=>p[2])),oldY=side[0][1];
   const outerX=walkBox.hi[0],walkY=walkBox.hi[1],next=[];
   if(joinX>innerX&&joinX<walkBox.lo[0]&&outsideZ>officeEndZ){
    const cornerX=walkBox.lo[0],cornerZ=walkBox.hi[2];
    const a=[joinX,oldY,officeEndZ],b=[joinX,oldY,outsideZ],c=[cornerX,walkY,outsideZ],d=[cornerX,walkY,officeEndZ];
    topTriangle(next,a,b,c);topTriangle(next,a,c,d);
    scene.addQuad(next,[joinX,groundY,outsideZ],[cornerX,groundY,outsideZ],c,b,[0,0,1]);
    const e=[outerX,walkY,outsideZ],f=[outerX,walkY,cornerZ],g=[cornerX,walkY,cornerZ];
    topTriangle(next,g,c,e);topTriangle(next,g,e,f);
    scene.addQuad(next,[cornerX,groundY,outsideZ],[outerX,groundY,outsideZ],e,c,[0,0,1]);
    scene.addQuad(next,[outerX,groundY,outsideZ],[outerX,groundY,cornerZ],f,e,[1,0,0]);
    add('EX-A-HOPE-PHOTO-OFFICE-END-WALK-RETURN',next,'#aaa89c',21);
    apron.walkJoin={x:[joinX,outerX],z:[officeEndZ,outsideZ]};
   }
  }
 }
 walk.photoOnly=false;
 for(const step of steps) step.photoOnly=false;
 // Across the fence, all four indoor originals show lower shrub cover in the windows
 // and isolated higher tips against the sky. The rear facade and RT03 photograph
 // also show the stand from outside. Its envelope is evidence, each root is illustrative.
 const rearContext=buildRearPlanting();
 function buildRearPlanting(){
  const boundary=root.hopeBoundaryGeometry?.get().points;
  if(!boundary||boundary.length<5)return null;
  const outsideX=z=>{
   const [a,b]=z<boundary[3][1]?[boundary[2],boundary[3]]:[boundary[3],boundary[4]];
   return a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]);
  };
  // Measured against the photographed window head/sill for apparent height.
  // Stations and setbacks describe background vegetation outside the parcel.
  const specimens=[[.7,4.1,3.3,1.9],[4.0,8.5,4.9,3.3],[7.1,3.1,3.0,2.3],
   [10.5,9.0,4.9,3.6],[14.1,5.2,3.8,3.0],[18.7,8.8,5.4,3.6],
   [22.7,4.0,3.7,3.1],[25.5,10.6,5.3,3.4],[29.1,5.8,4.3,2.9],
   [32.7,9.8,5.5,3.5],[37.3,6.1,4.4,2.7]];
  // Low-detail silhouettes follow samples of the same photographed leaf sprays
  // used at full quality. No photograph or texture is requested at startup.
  const templates=[{"p":[[3,31],[6,28],[11,43],[12,22],[16,51],[18,48],[22,60],[24,21],[26,49],[27,41],[32,21],[32,56],[33,55],[43,19],[44,58],[46,55],[47,49],[49,32],[54,25],[55,51],[58,38]],"f":[[19,16,20,3],[5,2,9,2],[15,16,19,1],[17,16,9,3],[18,17,13,3],[16,17,20,3],[17,18,20,4],[7,10,9,4],[10,7,13,4],[10,17,9,3],[17,10,13,2],[2,3,9,1],[3,7,9,2],[7,3,13,4],[5,4,2,2],[2,4,0,2],[8,5,9,1],[8,11,6,1],[4,8,6,0],[8,4,5,0],[15,12,16,1],[16,12,9,1],[11,12,14,0],[12,15,14,0],[12,8,9,1],[8,12,11,2],[1,2,0,0],[1,3,2,1]]},{"p":[[4,40],[11,29],[13,50],[16,20],[19,16],[23,57],[24,13],[26,49],[27,41],[32,13],[33,55],[34,58],[35,8],[46,12],[46,55],[47,49],[49,32],[57,20],[57,34],[63,51]],"f":[[3,1,0,1],[1,3,8,1],[1,2,0,2],[2,1,8,3],[16,15,8,1],[15,10,8,0],[10,15,14,0],[14,15,19,1],[9,16,8,1],[3,9,8,1],[9,6,12,4],[4,9,3,4],[9,4,6,3],[17,18,16,2],[15,18,19,0],[18,15,16,1],[10,7,8,0],[7,10,5,2],[7,2,8,2],[2,7,5,3],[10,11,5,3],[11,10,14,0],[13,17,16,2],[9,13,16,3],[13,9,12,4]]}];
  const leaves=Array.from({length:5},()=>[]),wood=[],sprays=[];
  const random=(seed,k)=>{const n=Math.sin(seed*126.7+k*337.1)*43758.55;return n-Math.floor(n);};
  function branch(a,b,r){wood.push(...scene.v17TubeRaw([a,b],r,5));}
  function spray(p,yaw,w,h,slot,tilt,flip){
   sprays.push([p,yaw,w,h,tilt,slot,flip]);
   const side=[Math.cos(yaw),0,Math.sin(yaw)],forward=side.map((v,k)=>k===0?-side[2]:k===1?0:side[0]);
   const shape=templates[slot-4];
   const points=shape.p.map(([px,py])=>{
    const u=(px/63-.5)*(flip?-1:1),v=.5-py/63;
    const depth=((1-Math.min(1,4*u*u+4*v*v))*.21+v*Math.sin(tilt))*h;
    return [p[0]+u*w*side[0]+depth*forward[0],p[1]+v*h*Math.cos(tilt),p[2]+u*w*side[2]+depth*forward[2]];
   });
   for(const [a,b,c,color] of shape.f){
    const va=points[a],vb=points[b],vc=points[c],ab=vb.map((q,j)=>q-va[j]),ac=vc.map((q,j)=>q-va[j]);
    const n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
    const len=Math.hypot(...n);if(!len)continue;
    const normal=n.map(v=>v/len);
    leaves[color].push(...va,...normal,...vb,...normal,...vc,...normal);
   }
  }
  for(const [i,[z,setback,crownHeight,radius]] of specimens.entries()){
   const height=crownHeight+.5+.38*random(i,76);
   const x=outsideX(z)+setback,base=-.28,lean=(random(i,0)-.5)*.45;
   const stem=t=>[x+lean*t,base+height*t,z+t*.19];
   branch(stem(0),stem(.78),height*.016);
   for(let j=0;j<10;j++){
    const t=.30+j*.067,angle=(i*.85+j*2.40)+(random(i,j+1)-.5)*.72;
    const reach=radius*(.46+.47*Math.sin((t-.10)*Math.PI))*(.79+.35*random(i,j+19));
    const joint=stem(t*.75),tip=[x+reach*Math.cos(angle),base+height*t,z+reach*Math.sin(angle)];
    branch(joint,tip,height*(.008-.004*t));
    spray(tip,angle+Math.PI*.42,radius*(.92+.42*random(i,j+31)),height*(.31+.15*random(i,j+43)),4+(j+i)%2,(random(i,j+55)-.5)*.65,j%3===0);
   }
  }
  const mesh=(id,raw,color,mat)=>{
   const o=scene.pushRuntimeMesh('HOPE-A-REAR-CONTEXT-'+id,'trees',color,1,raw,false,false);
   o.v8Material=mat;o.hopeRearPlanting=true;return o;
  };
  mesh('BRANCHES',wood,'#73694f',6);
  ['#7d944b','#98b156','#b2c072','#c5d586','#dce7a9'].forEach((color,i)=>mesh('FOLIAGE-'+i,leaves[i],color,5).hopeRearFoliageProxy=true);
  // A narrow off-site ground return meets the existing ground datum under the fence.
  // It stops at the ends of the evidenced planting and leaves the road clear.
  const ground=[],stations=[-1.5,2,9,17,24,boundary[3][1],33,40,43];
  const edges=stations.map((z,i)=>{const x=outsideX(z);return [[x-.04,-.258,z],[x+[.3,8,13,15,14,15,14,11,.32][i],-.31,z]];});
  for(let i=1;i<edges.length;i++)scene.addQuad(ground,edges[i-1][0],edges[i][0],edges[i][1],edges[i-1][1],[0,1,0]);
  mesh('GROUND',ground,'#849457',28);
  return {id:'OFFSITE-A-REAR',offsite:true,sprays,near:false,conflict:false};
 }
 // May 0041 and 0066/0069 show one mint beam above the rear openings
 // returning around a continuous corner pier at either end. Keep the
 // perforations already cut in the lower beam and the actual end faces.
 function rearFrame(){
  const retained=find('EX-A-V9-RETAINED-REAR-END-PAINT');
  const beam=find('EX-A-V21-REAR-MINT-STRUCTURAL-BANDS');
  const upper=find('V16-A-UPPER-MINT-PIER-CONTINUATIONS');
  const end=find('V16-A-END-WALL-MINT-CROSS-FRAMES');
  if(!retained||!beam||!upper||!end)return null;
  const x=wallBox.hi[0],near=wallBox.lo[2],far=wallBox.hi[2],endFaces=bounds(end);
  const seams=[endFaces.lo[2],endFaces.hi[2]],piers=[[17.095,17.275],[25.275,25.455]];
  const profile=root.hopePhotoTeacherRepair?.roofProfiles.A;
  const roofAt=x=>profile.y0+(profile.y1-profile.y0)*(x-profile.x0)/(profile.x1-profile.x0);
  let removed=0,moved=0;
  for(const mesh of [retained,beam,upper,end]){
   const raw=[],r=mesh.raw;
   for(let i=0;i<r.length;i+=18){
    const t=Array.from(r.subarray(i,i+18));
    const xs=[t[0],t[6],t[12]],ys=[t[1],t[7],t[13]],zs=[t[2],t[8],t[14]];
    const backFace=Math.min(...xs)>x+.013;
    const z0=Math.min(...zs),z1=Math.max(...zs),y0=Math.min(...ys),y1=Math.max(...ys);
    if(backFace&&(mesh===beam||mesh===retained)&&y0>=3.11999&&y1<=3.20001){
     // Keep the short vertical column heads in the tiled classroom mesh.
     // The source rear beam is a thinner sleeve than its painted piers.
     const stripe=mesh===beam?!piers.some(([a,b])=>z0>=a-.0001&&z1<=b+.0001):
      Math.min(...xs)>x+.044&&Math.max(...xs)<x+.063;
     if(stripe){removed++;continue;}
    }
    if(backFace){
     const horizontal=y0>=2.63999&&y1<=2.79001;
     const corner=!horizontal&&(mesh===upper||mesh===retained);
     const shift=corner&&z1<near+.20?seams[0]-(near+.005):
      corner&&z0>far-.30?seams[1]-(far-.105):0;
     for(let j=0;j<18;j+=6){
      // Press the old floating paint shells onto the masonry. Keeping a
      // small depth preserves the order of the vertical and horizontal coats.
      t[j]=x+.011+(t[j]-x-.08)*.045;
      if(mesh===upper&&profile&&t[j+1]>3.30)t[j+1]=roofAt(t[j])-.002;
      t[j+2]+=shift;
     }
     moved++;
    }else if(mesh===end){
     for(let j=0;j<18;j+=6){
      if(Math.abs(t[j]-x)<.0001)t[j]=x+.011;
      if(profile&&t[j+1]>3.30)t[j+1]=roofAt(t[j])-.002;
     }
    }
    raw.push(...t);
   }
   scene.replaceMesh(mesh,raw);delete mesh.pickBounds;
  }
  return {removedTriangles:removed,registeredTriangles:moved,endFaces:seams};
 }
 const rearPaint=rearFrame();
 root.hopePhotoFinalBlockA={
  sources:['aRear','oct26_a_baby','oct26_a_middle','nursery76','wa27_0028','p_0518_0061','p_0518_0066','p_0518_0069','oct26_a_oblique','oct26_a_overview','office','p_0520_0049','p_0520_0053','p_0520_0070'],
  created,doorGaps,accessGaps,walk:walk.id,plants,apron,courtyardApproaches,rearContext,rearPaint,
  remaining:'Roof and tank offsets, rear yard extent and levels remain photo estimates.'
 };
 root.HopeCampusCanopies?.sync();
 scene.refresh?.();
})(typeof window!=='undefined'?window:globalThis);
