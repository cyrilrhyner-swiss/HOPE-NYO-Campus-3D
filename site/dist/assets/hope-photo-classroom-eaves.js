/* The May roof-end close-ups show dark steel between the end walls and the
   blue verge. WA0028 also shows the shaded underside of the garden end.
   Continue the same steel and distinguish the soffit and folded verge. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 const rooms=root.hopePhotoRoofDetails?.rooms,teacher=root.hopePhotoTeacherRepair;
 if(!scene||!rooms||!teacher||root.hopeClassroomEaves)return;
 const active=id=>scene.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
 const roofEnds=block=>active('EX-'+block+'-ROOF-EDGES');
 function extent(mesh,axis){
  let min=Infinity,max=-Infinity;
  for(let i=axis;i<mesh.raw.length;i+=6){min=Math.min(min,mesh.raw[i]);max=Math.max(max,mesh.raw[i]);}
  return [min,max];
 }
 const members=[],porches=[],batches=[];
 // The section in the classrooms tilts to the roof normal. The older
 // members in the offices have upright painted-steel rectangular sections.
 function extend(raw,block,kind,x,y,start,end,width,depth,slope){
  const length=Math.hypot(1,slope),across=[1/length,slope/length,0],up=[-slope/length,1/length,0];
  const ring=z=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[
   x+.5*(u*width*across[0]+v*depth*up[0]),y+.5*(u*width*across[1]+v*depth*up[1]),z
  ]);
  const near=ring(Math.min(start,end)),far=ring(Math.max(start,end));
  const normals=[up.map(v=>-v),across,up,across.map(v=>-v)];
  // The ends are inside the original steel and the folded fascia.
  for(let i=0;i<4;i++){
   const next=(i+1)%4;
   scene.addQuad(raw,near[i],near[next],far[next],far[i],normals[i]);
  }
  if(end<start)scene.addQuad(raw,near[3],near[2],near[1],near[0],[0,0,-1]);
  else scene.addQuad(raw,far[0],far[1],far[2],far[3],[0,0,1]);
  members.push({block,kind,x,start,end,width,depth});
 }
 const refs=['A','B'].map(block=>{
  const profiles=teacher.roofProfiles[block],fascia=roofEnds(block);
  const bars=[0,1,2].map(i=>active('HOPE-PHOTO-'+block+'-TEACHER-PORCH-STEEL-'+i));
  const under=active('EX-'+block+'-ROOF-SOFFIT');
  const candidates=rooms.filter(room=>room.block===block);
  const nearest=candidates.sort((a,b)=>block==='A'?a.purlins[0].a[2]-b.purlins[0].a[2]:b.purlins[0].a[2]-a.purlins[0].a[2])[0];
  if(!fascia||!under||!profiles||!nearest||bars.some(o=>!o))return null;
  const edges=extent(fascia,2),slope=(profiles.y1-profiles.y0)/(profiles.x1-profiles.x0);
  return {block,profiles,bars,nearest,slope,classEnd:edges[block==='A'?0:1],officeEnd:edges[block==='A'?1:0]};
 });
 if(refs.some(r=>!r))return;
 for(const {block,profiles,bars,nearest,slope,classEnd,officeEnd} of refs){
  const raw=[];
  for(const p of nearest.purlins){
   const tip=block==='A'?p.a:p.b;
   const section=p.r*Math.SQRT2;
   extend(raw,block,'classroom',tip[0],tip[1],tip[2],classEnd,section,section,slope);
  }
  for(const p of teacher.steel.filter(p=>p.block===block&&Math.abs(p.a[0]-p.b[0])<.002)){
   const tip=block==='A'?p.b:p.a;
   extend(raw,block,'office',tip[0],tip[1],tip[2],officeEnd,p.width,p.depth,0);
  }
  // Lift the three existing porch purlins to the underside. They previously
  // stopped inside the end wall and hung below the sheets. Stretch their
  // original box vertices at that end to join the fascia in one piece.
  for(const bar of bars){
   const z=extent(bar,2),originalEnd=z[block==='A'?1:0],next=Array.from(bar.raw);
   let clearance=Infinity;
   for(let i=0;i<next.length;i+=6){
    const soffit=profiles.y0+(next[i]-profiles.x0)*slope;
    clearance=Math.min(clearance,soffit-next[i+1]);
   }
   for(let i=0;i<next.length;i+=6){
    next[i+1]+=clearance-.002;
    if(Math.abs(next[i+2]-originalEnd)<.001)next[i+2]=officeEnd;
   }
   scene.replaceMesh(bar,next);delete bar.pickBounds;
   porches.push({block,id:bar.id,start:originalEnd,end:officeEnd,lift:clearance-.002});
  }
  const o=scene.pushRuntimeMesh('EX-'+block+'-PHOTO-ROOF-END-PURLINS','existing','#704a40',1,raw,true,false);
  o.v8Material=9;o.v14Building=block;batches.push(o.id);
 }
 // The pale rooflights follow the same corrugation spacing as the adjacent
 // nursery sheets. Use the existing filtered profile without another texture.
 for(const o of scene.meshes)if(o.v36DaylightRoof)o.hopeClassroomSheet=6;
 const gardenEnd=finishGardenEnd();
 root.hopeClassroomEaves={members,porches,batches,gardenEnd,sources:['aRear','p_0520_0029','p_0520_0041','p_0518_0066','p_0520_0068','p_0520_0082','p_0520_0086']};
 scene.refresh();

 function finishGardenEnd(){
  const soffit=active('EX-A-ROOF-SOFFIT'),side=active('EX-Awall');
  if(!soffit||!side||!scene.clipPolygon||!scene.replaceMesh)return null;
  const wallZ=extent(side,2)[1],edgeZ=extent(soffit,2)[1],fold=.038;
  if(edgeZ-wallZ<.40||edgeZ-wallZ>.50)return null;
  const room=[],sheets=[],returnLip=[];
  function triangulate(raw,poly){
   for(let i=1;i+1<poly.length;i++)raw.push(...poly[0],...poly[i],...poly[i+1]);
  }
  for(let i=0;i<soffit.raw.length;i+=18){
   const verts=Array.from(soffit.raw.slice(i,i+18));
   if(verts[4]>-.8||Math.max(verts[2],verts[8],verts[14])<=wallZ){room.push(...verts);continue;}
   const tri=[verts.slice(0,6),verts.slice(6,12),verts.slice(12,18)];
   const end=scene.clipPolygon(tri,[[2,wallZ,true]]);
   for(const p of end.outside)triangulate(room,p);
   const tip=scene.clipPolygon(end.inside,[[2,edgeZ-fold,true]]);
   for(const p of tip.outside)triangulate(sheets,p);
   triangulate(returnLip,tip.inside);
  }
  if(!room.length||!sheets.length||!returnLip.length)return null;
  scene.replaceMesh(soffit,room);
  delete soffit.pickBounds;
  // Keep the same sheet plane, corrugations and cutaway controls. The dark
  // narrow lip is the folded return immediately under the blue fascia.
  const add=(id,color,raw,sheet)=>{
   const o=scene.pushRuntimeMesh(id,soffit.cat,color,soffit.alpha,raw,soffit.roof,soffit.photoOnly);
   o.v8Material=soffit.v8Material;
   o.v14Building='A';
   if(sheet)o.hopeClassroomSheet=soffit.hopeClassroomSheet;
   return id;
  };
  const panel=add('EX-A-RT03-GARDEN-SOFFIT','#60676d',sheets,true);
  const lip=add('EX-A-RT03-GARDEN-SOFFIT-VERGE','#3a414a',returnLip,false);
  return {sources:['wa27_0028','oct26_office_tank','p_0520_0070','p_0520_0049'],panel,lip,wallZ,edgeZ,fold,
   status:'The finish follows the existing roof underside. Fold width and finish colours are visual estimates.'};
 }
})(window);
