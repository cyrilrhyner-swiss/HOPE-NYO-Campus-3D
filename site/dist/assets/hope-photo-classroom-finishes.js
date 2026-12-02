/* Photographed exterior materials of Blocks A and B. The two JPEGs are surface
   samples of the original 20 May 2026 photos, rectified to their own planes.
   Neither sample includes a painted beam, soil, vegetation, signs or people.
   Keep them embedded so the portable model renders the same finishes offline. */
(function(root){
 'use strict';
 const brick={width:512,height:256,period:[2.52,.98],average:[191,170,139],strength:.94,mirror:true,src:'assets/media/privacy-material.svg'};
 const concrete={width:256,height:128,period:[1.52,.76],average:[175,166,152],strength:.90,mirror:true,src:'assets/media/privacy-material.svg'};
 // Rectified from the office porch in WA0086 and the primary slab in WA0084.
 const verandaConcrete={
  nursery:{...concrete,width:128,height:64,src:'assets/media/privacy-material.svg'},
  primary:{...concrete,width:128,height:64,src:'assets/media/privacy-material.svg'}
 };
 const sheet={width:256,height:1,period:[.608,1],average:[128,128,128],mirror:false};
 const tiles=new Map([[1,brick],[2,concrete],[3,sheet],[4,sheet]]);
 const contexts=new WeakMap();
 const classId=/^(?:EX-[AB]|V\d+-[AB](?:-|[123])|HOPE-PHOTO-(?:EX-)?[AB](?:-|[123]))/;
 const top=/^(?:EX-[AB]-PULT-MAIN|EX-Bveranda_roof|HOPE-PHOTO-A-VERANDA-SHEET|EX-A-V18-NURSERY-TRANSLUCENT-SHEET-TOP)$/;
 const underside=/^(?:EX-[AB]-ROOF-SOFFIT|EX-B-V9-CORRUGATED-VERANDA-SOFFIT|EX-A-V18-NURSERY-TRANSLUCENT-SHEET-UNDERSIDE)$/;
 const apron=/(?:veranda_(?:floor|nosing)|TEACHERROOM-PORCH-FLOOR|APRON|CONCRETE-WALK|COURTYARD-WALKWAY|WALK-RETURN|LANDING|OFFICE-ENTRY-(?:RAMP|THREE-RISERS)|^EX-[AB]foundation$)/i;
 const report={brick:0,concrete:0,roof:0,soffit:0,decoded:[]};
 const classify=(o)=>{
  if(o.hopeExteriorFinish)return o.hopeExteriorFinish;
  if(classId.test(o.id)&&[12,21].includes(o.v8Material)&&apron.test(o.id))return 2;
  if(top.test(o.id))return 3;
  if(underside.test(o.id))return 4;
  return 0;
 };
 function apply(scene){
  for(const o of scene.meshes){
   if((!o.hopeVerandaConcrete&&!classId.test(o.id))||o.hopeExteriorApplied||o.v9Decal||o.kind==='line')continue;
   o.hopeExteriorApplied=true;
   const kind=classify(o);
   if(kind){
    o.hopeExteriorFinish=kind;
    report[['','brick','concrete','roof','soffit'][kind]]++;
    if(kind===4){
     o.col=[.667,.676,.646];
     // The underside is the exposed face of the actual sheet. It follows the roof layer like the Block A canopy.
     if(o.id==='EX-B-V9-CORRUGATED-VERANDA-SOFFIT')o.photoOnly=false;
    }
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
 function texture(gl,kind,veranda){
  const tile=verandaConcrete[veranda]||tiles.get(kind);if(!tile||!tile.image&&!tile.pixels)return null;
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
  const kind=f[7].hopeExteriorFinish,isBrick=kind===1,isConcrete=kind===2,isSheet=kind===3||kind===4,horizontal=Math.abs(f[9])>.65;
  if(options.materialTextures===false||!kind||isBrick&&horizontal||isSheet&&!horizontal)return null;
  const tile=kind===4?undersideCpu:verandaConcrete[f[7].hopeVerandaConcrete]||tiles.get(kind);if(!tile?.levels)return null;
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
 for(const [name,tile] of Object.entries(verandaConcrete))loadPhoto(tile,name+'Concrete');
})(typeof window==='undefined'?globalThis:window);
