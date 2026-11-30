// The visible fittings at the T01 cubicle corner in photos WA0097/0098.
(function (root) {
 'use strict';
 const scene = root.hopePhotoCorrectionScene;
 if (!scene || root.hopePhotoT01CornerDetails) return;
 const find = id => scene.meshes.find(mesh => mesh.id === id && !mesh.hidden && mesh.raw?.length);
 const prior = find('R28-T01-PHOTO-DOWNPIPE');
 const side = find('R28-T01-WALL-D75');
 const roof = find('R28-T01-V46-ROOF-UNDERSIDE');
 if (!prior || !side || !roof) return;

 function bounds(mesh) {
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  for (let i=0;i<mesh.raw.length;i+=6) {
   for (let j=0;j<3;j++) {
    min[j]=Math.min(min[j],mesh.raw[i+j]);
    max[j]=Math.max(max[j],mesh.raw[i+j]);
   }
  }
  return {min,max};
 }
 function mount(id, color, material, raw) {
  const mesh=scene.pushRuntimeMesh('HOPE-PHOTO-T01-'+id,prior.cat,color,1,raw,false,false);
  mesh.v8Material=material;
  mesh.v11Toilet=true;
  return mesh.id;
 }
 const pipe=bounds(prior), wall=bounds(side), eave=bounds(roof);
 const z=(pipe.min[2]+pipe.max[2])*.5;
 const roofDepth=eave.max[2]-eave.min[2];
 if (roofDepth<=0 || z<wall.min[2] || z>wall.max[2]) return;
 const cornerZ=eave.max[2]-.025, eaveHeight=eave.max[1];
 const outsideWall=wall.max[0], stemX=outsideWall+.081, inletX=eave.max[0]+.02;
 const radius=.055, outletHeight=.16, outletX=stemX+.21;
 if (inletX-stemX<.10) return;

 // WA0097 shows the inlet at the back corner, a pipe running along the
 // short fascia and a second elbow returning to the wall-mounted stem.
 const route=[
  [inletX,eaveHeight+.040,cornerZ], [inletX,eaveHeight-.020,cornerZ],
  [inletX,eaveHeight-.052,cornerZ-.012], [inletX,eaveHeight-.078,cornerZ-.042],
  [inletX,eaveHeight-.088,cornerZ-.070], [inletX,eaveHeight-.105,z+.066],
  [inletX-.012,eaveHeight-.108,z+.035], [inletX-.037,eaveHeight-.110,z+.010],
  [inletX-.064,eaveHeight-.114,z], [stemX+.055,eaveHeight-.124,z],
  [stemX+.023,eaveHeight-.139,z], [stemX+.006,eaveHeight-.166,z],
  [stemX,eaveHeight-.194,z],
  [stemX,outletHeight+.065,z], [stemX+.016,outletHeight+.022,z],
  [stemX+.055,outletHeight,z], [outletX,outletHeight,z]
 ];
 const ids=[mount('DOWNPIPE','#919892',9,scene.v17TubeRaw(route,radius,12))];
 const collars=[], brackets=[];
 for (const y of [.77,1.80]) {
  collars.push(...scene.v17TubeRaw([[stemX,y-.016,z],[stemX,y+.016,z]],.059,12));
  brackets.push(...scene.boxRaw(outsideWall-.002,y-.019,z-.019,stemX,y+.019,z+.019));
 }
 ids.push(mount('DOWNPIPE-SUPPORTS','#777e77',9,collars.concat(brackets)));
 const lip=[], interior=[], count=12;
 const ring=(angle, inset, r)=>[outletX+inset,outletHeight+Math.cos(angle)*r,z+Math.sin(angle)*r];
 for(let i=0;i<count;i++){
  const a=i*Math.PI*2/count,b=(i+1)*Math.PI*2/count;
  scene.addQuad(lip,ring(a,0,radius),ring(b,0,radius),ring(b,0,.044),ring(a,0,.044),[1,0,0]);
  for(const p of [[outletX-.035,outletHeight,z],ring(a,-.035,.044),ring(b,-.035,.044)]) interior.push(...p,1,0,0);
 }
 ids.push(mount('DOWNPIPE-LIP','#a7ada4',9,lip),mount('DOWNPIPE-INTERIOR','#303932',0,interior));
 prior.hidden=true;

 // Both views show ribs in the pale roof sheets running down the slope,
 // across the red crossbars. Use one mesh for the visible undersheet profile.
 const pitchCount=Math.max(1,Math.round((eave.max[0]-eave.min[0])/.145));
 const pitch=(eave.max[0]-eave.min[0])/pitchCount;
 const depth=.014, slope=(eave.max[1]-eave.min[1])/roofDepth;
 const profile=[[0,0],[.54,0],[.65,depth],[.89,depth],[1,0]];
 const sheet=[], folds=[];
 function point(x,z,offset){return [x,eave.min[1]+(z-eave.min[2])*slope-offset,z];}
 for(let rib=0;rib<pitchCount;rib++){
  for(let i=1;i<profile.length;i++){
   const [left,leftDepth]=profile[i-1], [right,rightDepth]=profile[i];
   const x0=eave.min[0]+(rib+left)*pitch, x1=eave.min[0]+(rib+right)*pitch;
   const sideSlope=(leftDepth-rightDepth)/(x1-x0), scale=Math.hypot(sideSlope,1,slope);
   scene.addQuad(leftDepth===rightDepth?sheet:folds,point(x0,eave.min[2],leftDepth),point(x1,eave.min[2],rightDepth),
    point(x1,eave.max[2],rightDepth),point(x0,eave.max[2],leftDepth),[sideSlope/scale,-1/scale,slope/scale]);
  }
 }
 function roofFace(name, raw, shade) {
  const mesh=scene.pushRuntimeMesh('HOPE-PHOTO-T01-'+name,roof.cat,'#c3c8bd',roof.alpha,raw,roof.roof,roof.photoOnly);
  mesh.col=Array.from(roof.col,value=>value*shade);
  mesh.v8Material=roof.v8Material;
  return mesh.id;
 }
 const soffit=roofFace('CORRUGATED-SOFFIT',sheet,1);
 // Narrow darker flanks read in Fast mode too, where texture maps are off.
 const flankMesh=roofFace('SOFFIT-FOLDS',folds,.88);
 roof.hidden=true;

 root.hopePhotoT01CornerDetails={
  photos:['t01','WA0097','WA0098'],pipe:route,radius,sourceMesh:prior.id,meshes:ids,
  soffit:{meshes:[soffit,flankMesh],source:roof.id,pitchCount,pitch,depth}
 };
 scene.refresh();
})(window);
