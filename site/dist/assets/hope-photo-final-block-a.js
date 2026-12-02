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

 // The same dark skirt returns around the rear elevation and stops at each blue leaf.
 const skirt=[],skirtX=wallBox.hi[0]+.014;
 const edges=[wallBox.lo[2],...doorGaps.flat(),wallBox.hi[2]];
 for(let i=0;i<edges.length-1;i+=2) {
  const [a,b]=[edges[i],edges[i+1]];
  scene.addQuad(skirt,[skirtX,.08,a],[skirtX,.245,a],[skirtX,.245,b],[skirtX,.08,b],[1,0,0]);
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
 root.hopePhotoFinalBlockA={
  sources:['aRear','p_0518_0061','p_0518_0066','p_0518_0069','oct26_a_oblique','oct26_a_overview','office','p_0520_0049','p_0520_0053','p_0520_0070'],
  created,doorGaps,accessGaps,walk:walk.id,plants,apron,
  remaining:'Roof and tank offsets, rear yard extent and levels remain photo estimates.'
 };
 scene.refresh?.();
})(typeof window!=='undefined'?window:globalThis);
