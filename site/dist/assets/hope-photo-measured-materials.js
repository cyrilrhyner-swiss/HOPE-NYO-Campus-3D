/* Local material readings from the Ngarama school photographs. The three
   tank bases share geometry conventions but use different photographed
   finishes. Registered artwork uses its existing wall coordinates. */
(function(root){
 'use strict';
 const catalog={"t01EndClay":[256,128,""],"boardP1":[512,128,""],"boardP3":[512,128,""],"middleCounting":[64,128,""],"middleFigure":[32,64,""],"middleBoardLeft":[32,32,""],"middleBoardCentre":[32,32,""],"middleBoardRight":[32,32,""],"entryBanner":[256,128,""],"entryPierWoodland":[64,256,""],"entryPierClassroom":[64,256,""],"fieldstone":[512,128,""],"storeBase":[512,64,""],"officeBase":[256,128,""],"primaryPorch":[256,256,""],"primaryClay":[512,256,""],"storeClay":[256,256,""],"passageSlab":[256,256,""],"V9-A-ORIGINAL-PHOTO-CHILDREN-1-L":[32,64,""],"V9-A-ORIGINAL-PHOTO-CHILDREN-1-R":[32,64,""],"V9-A-ORIGINAL-PHOTO-CHILDREN-2":[32,64,""],"V9-A-ORIGINAL-PHOTO-NUMERALS-1-L":[64,32,""],"V9-A-ORIGINAL-PHOTO-NUMERALS-1-R":[64,32,""],"V9-A-ORIGINAL-PHOTO-NUMERALS-2-L":[64,32,""],"V9-A-ORIGINAL-PHOTO-NUMERALS-2-R":[64,32,""],"V9-A-ORIGINAL-PHOTO-NUMERALS-3":[64,32,""],"EX-A-V25-NURSERY-CHALKBOARD-PHOTO-0":[512,128,""],"EX-A-V25-NURSERY-CHALKBOARD-PHOTO-1":[256,32,""],"EX-A-V25-NURSERY-CHALKBOARD-PHOTO-2":[128,32,""],"EX-A-V25-NURSERY-DAYS-SHEET-PHOTO":[128,128,""],"EX-A-V25-NURSERY-DIAGRAM-SHEET-PHOTO":[64,128,""],"EX-A-V25-NURSERY-ABOVE-LEFT-SHEET-PHOTO":[32,64,""],"EX-A-V25-NURSERY-ABOVE-RIGHT-SHEET-PHOTO":[32,64,""],"EX-toilet-garden-V26-PHOTO-BLANK-END-LOW-BRICK":[1024,256,""],"EX-toilet-garden-V26-PHOTO-BLANK-END-UPPER-BRICK":[512,128,""],"EX-toilet-garden-V26-PHOTO-FRONT-SCREEN-BRICK":[1024,512,""],"EX-A-V48-BABY-PHOTO-MURAL":[128,128,""]};
 // Labelled October Primary 2. Rectified board pigments; unseen edges softened.
 catalog.boardP2=[512,128,''];
 // October Middle Class. Small unobstructed samples from the two floor covers.
 catalog.nurseryPadWeave=[32,16,""];
 catalog.nurseryPadPlain=[32,16,""];
 // Isolated grain above the fence wire in May 0039; normalized for lateral sunlight.
 catalog.entrancePole=[32,128,''];
 // Low pier surfaces from May 0066 (nursery) and 0053 (primary). The first texel row is ground level.
 catalog.nurseryMintRender=[32,256,''];
 catalog.primaryMintRender=[32,256,''];
 // May WA0067, sunlit concrete before the office steps. Sample corners in
 // source pixels: (1150,903), (1252,958), (1440,948), (1338,893).
 catalog.primaryEntryConcrete=[128,128,''];
 const scene=root.hopePhotoCorrectionScene;
 if(!scene)return;
 const tiles=new Map(),contexts=new WeakMap();
 function tileFor(key){
  let tile=tiles.get(key);
  if(!tile){
   const record=catalog[key];if(!record)return null;
   tile={key,width:record[0],height:record[1],levels:null,image:null};tiles.set(key,tile);
  }
  return tile;
 }
 function prepareCpuLevels(tile){
  if(tile.levels)return true;
  if(!tile.image||tile.cpuReadbackFailed)return false;
  try{
   const canvas=root.document.createElement('canvas');canvas.width=tile.width;canvas.height=tile.height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(tile.image,0,0);
   const pixels=ctx.getImageData(0,0,tile.width,tile.height).data,levels=[pixels];
   let w=tile.width,h=tile.height;
   while(w>1||h>1){
    const nw=Math.max(1,w>>1),nh=Math.max(1,h>>1),src=levels.at(-1),out=new Uint8Array(nw*nh*4);
    for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){
     const a=(Math.min(h-1,2*y)*w+Math.min(w-1,2*x))*4,b=a+(w>1?4:0),c=a+(h>1?w*4:0),d=c+(w>1?4:0);
     for(let k=0;k<3;k++)out[4*(y*nw+x)+k]=(src[a+k]+src[b+k]+src[c+k]+src[d+k]+2)>>2;
    }
    levels.push(out);w=nw;h=nh;
   }
   tile.levels=levels;return true;
  }catch(error){tile.cpuReadbackFailed=true;return false;}
 }
 function load(tile){
  if(typeof root.Image!=='function')return;
  const image=new root.Image();
  image.onload=()=>{
   tile.image=image;
   // WebGL uploads the decoded image directly. Build software pixel levels
   // only for a surface that the CPU renderer actually needs to sample.
   image.onload=null;scene.refresh();
  };
  image.src='assets/media/privacy-material.svg';
 }
 function texture(gl,tile){
  if(!tile.image)return null;
  let cache=contexts.get(gl);if(!cache){cache=new Map();contexts.set(gl,cache);}
  if(cache.has(tile))return cache.get(tile);
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile.image);
  for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic');if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  cache.set(tile,t);return t;
 }
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 function decalPlanes(mesh){
  // Mirror/registration edits can change both the triangle order and the UVs.
  // Recover each live vertex's local coordinates using the original UV map.
  const h=mesh.v9Photo.homography,uv=mesh.v9PhotoUV,planes=[];
  for(let t=0;t<2;t++){
   const P=[],T=[];
   for(let j=0;j<3;j++){
    const i=t*3+j,p=uv[i*3]/uv[i*3+2],q=uv[i*3+1]/uv[i*3+2];
    const A=h[0]-p*h[6],B=h[1]-p*h[7],C=h[3]-q*h[6],D=h[4]-q*h[7],E=p-h[2],F=q-h[5],det=A*D-B*C;
    P.push(Array.from(mesh.raw.slice(i*6,i*6+3)));T.push([(E*D-B*F)/det,(A*F-E*C)/det]);
   }
   const d=sub(P[1],P[0]),e=sub(P[2],P[0]),dd=dot(d,d),de=dot(d,e),ee=dot(e,e),det=dd*ee-de*de;
   const plane=k=>{const s=T[1][k]-T[0][k],t=T[2][k]-T[0][k],v=d.map((n,j)=>(n*(s*ee-t*de)+e[j]*(t*dd-s*de))/det);return [...v,T[0][k]-dot(v,P[0])];};
   planes.push([plane(0),plane(1)]);
  }
  return planes;
 }
 const attach=(o,key,mode,rect)=>{
  const tile=tileFor(key);if(!tile)return;
  o.hopeMeasuredSurface={tile,mode,rect,gain:o.col.map(c=>1/Math.max(1,c*255))};
 };
 const bases=scene.entities;
 const tankGeo=root.hopePhotoTankPlinths;
 for(const o of scene.meshes){
  if(o.hidden&&!o.hopeNurseryFloorPad)continue;
  const print=o.hopeEntrancePrint||o.hopeTeachingPrint;
  if(print){
   const {key,mode,rect}=print;attach(o,key,mode,rect);
  }else if(o.hopeNurseryFloorPad){
   const {tile,repeat}=o.hopeNurseryFloorPad;attach(o,tile,2,[1/repeat[0],1/repeat[1],0,0]);
  }else if(o.v9Decal&&catalog[o.id]){
   attach(o,o.id,4,null);o.hopeMeasuredSurface.planes=decalPlanes(o);
  }else if(/^(?:V16-A-(?:END-WALL-MINT-CROSS-FRAMES|UPPER-MINT-PIER-CONTINUATIONS)|EX-A-V(?:21-REAR-MINT-STRUCTURAL-BANDS|9-RETAINED-REAR-END-PAINT))$/.test(o.id)){
   attach(o,'nurseryMintRender',1,[1/.16,1/3.5,0,0]);
  }else if(o.id==='HOPE-PHOTO-B-ENTRY-END-BEAM'||/^V16-B-(?:END-WALL-MINT-CROSS-FRAMES|UPPER-MINT-PIER-CONTINUATIONS)$/.test(o.id)){
   attach(o,'primaryMintRender',1,[1/.15,1/3.5,0,0]);
  }else if(o.id==='HOPE-BOUNDARY-ENTRANCE-TIMBER-POLE'){
   const pole=root.hopeBoundaryGeometry?.get().entrance.landmarks.timberPole;
   if(pole)attach(o,'entrancePole',3,[...pole.center,1/.73,2.05]);
  }else if(o.id==='R28-T01-WALL-D75'||o.id==='HOPE-PHOTO-T01-BLANK-END-HEAD'){
   // Six courses from the blank end in WA0097. One world-space mapping
   // carries the same running bond across the original wall and its head.
   attach(o,'t01EndClay',1,[1/1.36,1/.48,0,0]);
  }else if(o.id==='EX-B-V11-TEACHERROOM-DIVIDER-MINT-RETURN'){
   attach(o,'primaryPorch',5,[15,1/3.631,.13,1/4.17]);
  }else if(o.id==='EX-Bwall'||o.id==='EX-B-HIGH-WALL-TRAPEZOIDS'||/^V56-B-END-INFILL/.test(o.id)){
   attach(o,'primaryClay',1,[1/3.12,1/1.75,0,0]);
  }else if(/^R28-STORAGE-WALL-(?:L|R|HIGH)$/.test(o.id)){
   attach(o,'storeClay',1,[1/1.47,1/1.78,0,0]);
  }else if(/^EX-B-(?:V30-END-LOW-APRON(?:-RETURN)?|V30-OFFICE-ENTRY-THREE-RISERS|OFFICE-ENTRY-RAMP)$/.test(o.id)){
   // Use one world-space repeat across the adjoining surfaces, so the
   // concrete grain stays continuous at the apron, ramp and tread seams.
   attach(o,'primaryEntryConcrete',2,[1/.74,1/.74,0,0]);
  }else if(o.id==='HOPE-PHOTO-PASSAGE-RAISED-SLAB'||o.id==='HOPE-PHOTO-FINAL-STORAGE-ENTRY-RAMP'){
   attach(o,'passageSlab',2,[1/1.36,1/1.52,0,0]);
  }else if(o.id==='HOPE-PHOTO-RT01-PLINTH-MORTAR'&&tankGeo){
   const p=tankGeo.rt01;attach(o,'fieldstone',3,[...p.centre,1/(p.top-.055-p.lower),p.top-.055]);
  }else if(/^HOPE-PHOTO-RT01-PLINTH-FACE-/.test(o.id)){
   o.hopeFieldstoneBacking=tileFor('fieldstone');
  }else if((o.hopeRt02PlinthFace||o.id==='HOPE-PHOTO-RT02-BASE-RETAINED')&&bases.rt02){
   const p=bases.rt02.pos;attach(o,'storeBase',7,[p[0],p[2],1/(tankGeo.rt02Base.seat-tankGeo.rt02Base.bottom),tankGeo.rt02Base.seat]);
  }else if(/^HOPE-PHOTO-RT03-PLINTH-FACE-/.test(o.id)&&tankGeo){
   const p=tankGeo.rt03;attach(o,'officeBase',3,[...p.centre,1/(p.top-.035-p.lower),p.top-.035]);
  }
 }
 function cpu(face,options,w,h){
  const o=face[7],surface=o.hopeMeasuredSurface;if(!surface||!options.materialTextures)return null;
  const {mode,rect,tile}=surface,horizontal=Math.abs(face[9])>.65;
  if((mode===1||mode===3||mode===7)&&horizontal||mode===2&&!horizontal)return null;
  if(!prepareCpuLevels(tile))return null;
  let u,v;
  if(mode===4){[u,v]=surface.planes[face[18]>=18?1:0];}
  else if(mode===5||mode===6){
   u=mode===6?[0,0,rect[1],-rect[0]*rect[1]]:[rect[1],0,0,-rect[0]*rect[1]];v=[0,-rect[3],0,1+rect[2]*rect[3]];
  }else if(mode===3||mode===7){
   // RT02 has one registered turn; the other cylindrical samples tile four times.
   const dx=face[11]-rect[0],dz=face[13]-rect[1],r2=dx*dx+dz*dz;
   const turns=mode===7?1:4,turn=turns/(2*Math.PI),ux=-dz*turn/r2,uz=dx*turn/r2;
   u=[ux,0,uz,turn*(Math.atan2(dz,dx)+Math.PI)-ux*face[11]-uz*face[13]];
   v=[0,-rect[2],0,rect[3]*rect[2]];
  }else{
   u=mode===1&&Math.abs(face[8])>Math.abs(face[10])?[0,0,rect[0],0]:[rect[0],0,0,0];
   v=mode===1?[0,-rect[1],0,0]:[0,0,rect[1],0];
  }
  const inv=options.inverseVP,near=options.near||.12,far=options.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
  const screen=p=>{const at=i=>p[0]*inv[i]+p[1]*inv[i+1]+p[2]*inv[i+2];return [2*at(0)/w,-2*at(4)/h,-at(0)+at(4)+A*at(8)+at(12),B*at(8)+p[3]];};
  u=screen(u);v=screen(v);
  const dx=options.eye[0]-face[11],dy=options.eye[1]-face[12],dz=options.eye[2]-face[13];
  const tangent=Math.max(.12,Math.abs(face[8]*dx+face[9]*dy+face[10]*dz)/Math.max(.01,Math.hypot(dx,dy,dz)));
  const texels=Math.max(Math.hypot(u[0],u[1])*tile.width,Math.hypot(v[0],v[1])*tile.height)*Math.min(face[15],face[16],face[17])/Math.sqrt(tangent);
  const level=Math.max(0,Math.min(tile.levels.length-1,Math.floor(Math.log2(Math.max(1,texels)))));
  return {u,v,tw:Math.max(1,tile.width>>level),th:Math.max(1,tile.height>>level),periodU:1,periodV:1,grid:true,mirror:mode<4,registered:true,clampEdges:mode>=4,gain:surface.gain,data:tile.levels[level]};
 }
 root.HopeMeasuredMaterials={cpu,texture};
 for(const tile of tiles.values())load(tile);
})(window);
