/* Photographed exterior materials of Blocks A and B. The two JPEGs are surface
   samples of the original 20 May 2026 photos, rectified to their own planes.
   Neither sample includes a painted beam, soil, vegetation, signs or people.
   Keep them embedded so the portable model renders the same finishes offline. */
(function(root){
 'use strict';
 const brick={width:512,height:256,period:[2.52,.98],average:[191,170,139],strength:.94,mirror:true,src:'assets/media/privacy-material.svg'};
 const concrete={width:256,height:128,period:[1.52,.76],average:[175,166,152],strength:.90,mirror:true,src:'assets/media/privacy-material.svg'};
 const sheet={width:256,height:1,period:[.608,1],average:[128,128,128],mirror:false};
 const tiles=new Map([[1,brick],[2,concrete],[3,sheet],[4,sheet]]);
 const contexts=new WeakMap();
 const classId=/^(?:EX-[AB]|V\d+-[AB](?:-|[123])|HOPE-PHOTO-(?:EX-)?[AB](?:-|[123]))/;
 const brickPart=/^(?:EX-[AB]wall|EX-A-V21-REAR-CLASSROOM-WALL|EX-A-V9-OFFICE-CORRECTED-UPPER-WALL|EX-B-HIGH-WALL-TRAPEZOIDS|V56-[AB]-END-INFILL-(?:HIGH|LOW))$/;
 const top=/^(?:EX-[AB]-PULT-MAIN|EX-Bveranda_roof|HOPE-PHOTO-A-VERANDA-SHEET|EX-A-V18-NURSERY-TRANSLUCENT-SHEET-TOP)$/;
 const underside=/^(?:EX-[AB]-ROOF-SOFFIT|EX-B-V9-CORRUGATED-VERANDA-SOFFIT|HOPE-PHOTO-A-VERANDA-SOFFIT|EX-A-V18-NURSERY-TRANSLUCENT-SHEET-UNDERSIDE)$/;
 const apron=/(?:veranda_(?:floor|nosing)|TEACHERROOM-PORCH-FLOOR|APRON|CONCRETE-WALK|COURTYARD-WALKWAY|WALK-RETURN|LANDING|OFFICE-ENTRY-(?:RAMP|THREE-RISERS)|^EX-[AB]foundation$)/i;
 const report={brick:0,concrete:0,roof:0,soffit:0,mint:0,blue:0,decoded:[]};
 const classify=(o)=>{
  if(brickPart.test(o.id))return 1;
  if(classId.test(o.id)&&[12,21].includes(o.v8Material)&&apron.test(o.id))return 2;
  if(top.test(o.id))return 3;
  if(underside.test(o.id))return 4;
  return 0;
 };
 function apply(scene){
  for(const o of scene.meshes){
   if(!classId.test(o.id)||o.hopeExteriorApplied||o.v9Decal||o.kind==='line')continue;
   o.hopeExteriorApplied=true;
   const kind=classify(o);
   if(kind){
    o.hopeExteriorFinish=kind;
    if(/^EX-[AB]-ROOF-SOFFIT$/.test(o.id))o.hopeClassroomSheet=o.id==='EX-B-ROOF-SOFFIT'?5:6;
    report[['','brick','concrete','roof','soffit'][kind]]++;
    if(kind===1)o.col=brick.average.map(v=>v/255);
    if(kind===4){
     o.col=[.667,.676,.646];
     // The underside is the exposed face of the actual sheet. It follows the roof layer like the Block A canopy.
     if(o.id==='EX-B-V9-CORRUGATED-VERANDA-SOFFIT')o.photoOnly=false;
    }
   }else if((o.v8Material===14||o.id.endsWith('-ENTRY-END-BEAM'))&&/PIER|BEAM|BAND|END-WALL-MINT|RETAINED-REAR-END-PAINT/.test(o.id)&&o.col[1]>o.col[0]){
    // Common sunlit mint piers on the near and far ends; preserve each part's undertone.
    o.col=o.col.map((v,i)=>Math.min(1,v*[1.005,1.034,1.04][i]));report.mint++;
   }else if(o.v8Material===9&&o.col[2]>o.col[0]*2.5&&o.col[2]>o.col[1]*1.32&&/(?:BLUE-FRAME|FIXED-FRAME|BLUE-LEAF|HINGE-STILE|LATCH-STILE|SECURITY-BAR|TOP-RAIL|MID-RAIL|LOWER-PANEL|GRILLE|BLUE-CASING|RAISED-BORDERS|PRESSED-CENTRES)/.test(o.id)){
    // In the May veranda views the blue casing/leaf is deeper than the blue eaves.
    o.col=o.col.map((v,i)=>v*[.94,.88,.95][i]);report.blue++;
   }
  }
  scene.refresh?.();
 }
 function makeLevels(tile,pixels,channels){
  let width=tile.width,height=tile.height,level=pixels;
  tile.levels=[];
  for(;;){
   tile.levels.push(level);
   if(width===1&&height===1)break;
   const nw=Math.max(1,width>>1),nh=Math.max(1,height>>1),next=new Float32Array(nw*nh*channels);
   for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){
    const a=(2*y*width+2*x)*channels,b=a+(width>1?channels:0),c=a+(height>1?width*channels:0),d=c+b-a;
    for(let k=0;k<channels;k++)next[(y*nw+x)*channels+k]=(level[a+k]+level[b+k]+level[c+k]+level[d+k])*.25;
   }
   level=next;width=nw;height=nh;
  }
 }
 // A rounded ridge and a broader pan reproduce the visible alternating folds.
 // Pitch is approximate. Filtering the 1D profile keeps remote sheets stable.
 const profile=new Uint8Array(sheet.width*4),undersideProfile=new Float32Array(sheet.width),roofProfile=new Float32Array(sheet.width);
 for(let i=0;i<sheet.width;i++){
  const phase=(i+.5)/sheet.width*8*Math.PI*2,wave=Math.cos(phase),flank=Math.sin(phase)*(.65+.35*wave),trough=(1-wave)*.5;
  profile[4*i]=Math.round(127.5+127.5*flank);profile[4*i+1]=Math.round(255*trough);profile[4*i+2]=0;profile[4*i+3]=255;
  roofProfile[i]=1+.12*flank-.035*trough;undersideProfile[i]=1+.19*flank-.082*trough;
 }
 sheet.pixels=profile;const undersideCpu={...sheet};makeLevels(sheet,roofProfile,1);makeLevels(undersideCpu,undersideProfile,1);
 // The classroom undersides show flat pans with an asymmetric, pronounced
 // rib. The cross-section is the median of 381 profiles on the unobstructed
 // P2 photograph projected to the existing roof plane. Pitch is approximate.
 const observedRib=[62, 70, 76, 89, 110, 126, 134, 138, 139, 140, 141, 141, 141, 140, 140, 140, 140, 139, 140, 139, 139, 139, 139, 140, 139, 139, 139, 138, 138, 138, 138, 138, 138, 138, 138, 138, 138, 138, 138, 138, 137, 137, 137, 137, 136, 136, 136, 137, 137, 137, 135, 132, 128, 124, 119, 118, 117, 116, 113, 110, 105, 92, 82, 75];
 // The nursery uses a much finer sheet, independently sampled from the clear
 // upper pans in the Middle Class photo (575 intervals, median 0.083 m).
 const nurseryRib=[121, 121, 122, 122, 123, 123, 123, 124, 124, 125, 125, 126, 127, 127, 127, 128, 128, 129, 129, 130, 130, 131, 132, 132, 132, 133, 133, 134, 134, 134, 134, 134, 134, 134, 134, 134, 134, 134, 133, 133, 132, 132, 132, 131, 131, 130, 130, 130, 129, 129, 128, 128, 127, 126, 125, 124, 123, 122, 121, 120, 119, 118, 118, 117];
 for(const [id,rib,pitch] of [[5,observedRib,.193],[6,nurseryRib,.083]]){
  const sheet={width:512,height:1,period:[8*pitch,1],mirror:false,pixels:new Uint8Array(512*4)};
  const ratios=Float32Array.from({length:512},(_,i)=>{
   const value=rib[i%64],j=i*4;sheet.pixels[j]=value;sheet.pixels[j+3]=255;return value/128;
  });
  makeLevels(sheet,ratios,1);tiles.set(id,sheet);
 }
 function loadPhoto(tile,name){
  if(typeof root.Image!=='function')return;
  const image=new root.Image();
  image.onload=()=>{
   tile.image=image;
   try{
    const canvas=root.document.createElement('canvas');canvas.width=tile.width;canvas.height=tile.height;
    const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
    const data=context.getImageData(0,0,tile.width,tile.height).data,ratios=new Float32Array(tile.width*tile.height*3);
    for(let i=0;i<ratios.length;i++){const k=i%3;ratios[i]=1+tile.strength*(data[4*Math.floor(i/3)+k]/tile.average[k]-1);}
    makeLevels(tile,ratios,3);
   }catch(error){/* WebGL can use the decoded image even on devices without a second Canvas context. */}
   report.decoded.push(name);root.hopePhotoCorrectionScene?.refresh();
  };
  image.src=tile.src;
 }
 function texture(gl,kind){
  const tile=tiles.get(kind);if(!tile||!tile.image&&!tile.pixels)return null;
  let textures=contexts.get(gl);if(!textures){textures=new Map();contexts.set(gl,textures);}
  if(textures.has(tile))return textures.get(tile);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  if(tile.pixels)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,tile.width,tile.height,0,gl.RGBA,gl.UNSIGNED_BYTE,tile.pixels);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tile.image);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,tile.mirror?gl.MIRRORED_REPEAT:gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic');if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  textures.set(tile,texture);return texture;
 }
 function cpuSurface(f,options,width,height){
  const kind=f[7].hopeClassroomSheet||f[7].hopeExteriorFinish,isBrick=kind===1,isConcrete=kind===2,isSheet=kind>=3&&kind<=6,horizontal=Math.abs(f[9])>.65;
  if(options.materialTextures===false||!kind||isBrick&&horizontal||isSheet&&!horizontal)return null;
  const tile=kind===4?undersideCpu:tiles.get(kind);if(!tile?.levels)return null;
  const wallAxis=Math.abs(f[8])>Math.abs(f[10])?2:0,axis=isSheet?2:isConcrete&&horizontal?0:wallAxis;
  const near=options.near||.12,far=options.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near),inv=options.inverseVP;
  const world=j=>[2*inv[j]/width,-2*inv[4+j]/height,-inv[j]+inv[4+j]+A*inv[8+j]+inv[12+j],B*inv[8+j]];
  const u=world(axis),v=world(isConcrete&&horizontal?2:1),[periodU,periodV]=tile.period;
  if(isBrick)for(let k=0;k<4;k++)v[k]*=-1;
  // Estimate world-space texture footprint including perspective foreshortening.
  const distance=Math.min(f[15],f[16],f[17]);let tangent=1;
  if(options.eye){
   const dx=options.eye[0]-f[11],dy=options.eye[1]-f[12],dz=options.eye[2]-f[13];
   tangent=Math.max(.16,Math.abs(f[8]*dx+f[9]*dy+f[10]*dz)/Math.max(.01,Math.hypot(dx,dy,dz)));
  }
  const texU=Math.hypot(u[0],u[1])*tile.width/periodU,texV=isSheet?0:Math.hypot(v[0],v[1])*tile.height/periodV;
  const level=isSheet?0:Math.min(tile.levels.length-1,Math.max(0,Math.floor(Math.log2(Math.max(1,distance*Math.max(texU,texV)/Math.sqrt(tangent))))));
  return {u,v,periodU,periodV,tw:Math.max(1,tile.width>>level),th:Math.max(1,tile.height>>level),data:tile.levels[level],grid:true,mirror:tile.mirror,rgb:!isSheet,ridges:isSheet,ridgeMean:isSheet?tile.levels.at(-1)[0]:1};
 }
 root.HopeClassroomExteriorFinishes={apply,texture,cpuSurface,report};
 if(root.hopePhotoCorrectionScene)apply(root.hopePhotoCorrectionScene);
 loadPhoto(brick,'brick');loadPhoto(concrete,'concrete');
})(typeof window==='undefined'?globalThis:window);
