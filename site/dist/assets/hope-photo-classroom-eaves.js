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
 const officeSheets=profileOfficeRoof();
 root.hopeClassroomEaves={members,porches,batches,gardenEnd,officeSheets,sources:['aRear','p_0520_0029','p_0520_0041','p_0518_0066','p_0520_0068','p_0520_0082','p_0520_0086']};
 scene.refresh();


 // In the October view the crests are visible against the sky at the office.
 // Add just the raised faces. The valleys are the existing pitched sheet.
 function profileOfficeRoof(){
  const roof=active('EX-A-PULT-MAIN'),office=active('EX-A-V11-TEACHERROOM-PORCH-FLOOR');
  if(!roof||!office)return null;
  const [x0,x1]=extent(roof,0),[yLow,yHigh]=extent(roof,1);
  const start=extent(office,2)[0],end=extent(roof,2)[1],slope=(yLow-yHigh)/(x1-x0);
  const pitch=.195,rise=.020,foot=.058,crown=.021,raw=[];
  const point=(x,z,h)=>[x,yHigh+slope*(x-x0)+h,z];
  for(let z=end-.008;z-foot>=start;z-=pitch){
   const shoulder=(foot-crown)/2,stations=[z-foot,z-foot+shoulder,z-shoulder,z];
   const heights=[0,rise,rise,0];
   const high=stations.map((station,i)=>point(x0,station,heights[i]));
   const low=stations.map((station,i)=>point(x1,station,heights[i]));
   for(let i=0;i<3;i++){
    const dz=stations[i+1]-stations[i],dy=heights[i+1]-heights[i];
    const norm=Math.hypot(slope,1,dy/dz),normal=[-slope/norm,1/norm,-dy/dz/norm];
    scene.addQuad(raw,high[i],high[i+1],low[i+1],low[i],normal);
   }
   scene.addQuad(raw,high[0],high[3],high[2],high[1],[-1,0,0]);
   scene.addQuad(raw,low[0],low[1],low[2],low[3],[1,0,0]);
  }
  const color='#'+roof.col.map(value=>Math.round(value*255).toString(16).padStart(2,'0')).join('');
  const mesh=scene.pushRuntimeMesh('EX-A-OFFICE-PROFILED-SHEET-TOP',roof.cat,color,roof.alpha,raw,roof.roof,roof.photoOnly);
  mesh.v14Building='A';mesh.v8Material=roof.v8Material;
  return {id:mesh.id,source:'oct26_office_tank',start,end,pitch,rise};
 }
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
