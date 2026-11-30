'use strict';
/* Apply a bounded GPU upload budget without changing original photo bytes,
 * reference-photo dimensions, UV registrations, or the portable asset inventory. */
const fs=require('node:fs');
const planSource=`function v9PhotoUploadPlan(width,height,gpuMaximum,quality){
 const w=Math.max(1,Math.floor(Number(width)||1)),h=Math.max(1,Math.floor(Number(height)||1));
 const requested=quality==='low'?1024:quality==='high'?4096:2048;
 const device=Number.isFinite(gpuMaximum)&&gpuMaximum>0?Math.floor(gpuMaximum):2048;
 const limit=Math.max(1,Math.min(requested,device));
 const scale=Math.min(1,limit/Math.max(w,h));
 const uploadWidth=Math.max(1,Math.floor(w*scale)),uploadHeight=Math.max(1,Math.floor(h*scale));
 return {width:uploadWidth,height:uploadHeight,sourceWidth:w,sourceHeight:h,limit,resampled:uploadWidth!==w||uploadHeight!==h,sourceRgbaBytes:w*h*4,uploadRgbaBytes:uploadWidth*uploadHeight*4};
}`;
const budgetSource=`
// Budget only GPU display copies; Photos and offline export retain original bytes.
${planSource}
const v9TextureMetrics=new Map();
window.hopeTexturePerformance={
 plan:v9PhotoUploadPlan,
 snapshot(){const textures=[...v9TextureMetrics.values()].map(x=>({...x}));return {textures,count:textures.length,sourceRgbaBytes:textures.reduce((s,x)=>s+x.sourceRgbaBytes,0),uploadRgbaBytes:textures.reduce((s,x)=>s+x.uploadRgbaBytes,0),note:'RGBA pixel storage estimates only; decoded image and driver allocations differ.'};}
};
`;
function replaceOnce(html,find,replacement){if(html.split(find).length!==2)throw Error('Performance patch anchor missing or repeated: '+find.slice(0,65));return html.replace(find,replacement);}
function apply(html){
 if(html.includes('function v9PhotoUploadPlan('))return html;
 html=replaceOnce(html,'const v9PhotoTextures=new Map();',budgetSource+'const v9PhotoTextures=new Map();');
 html=replaceOnce(html,"  if(maxSize>0&&(width>maxSize||height>maxSize))throw Error('Original photograph exceeds this graphics device texture size');",'  const uploadPlan=v9PhotoUploadPlan(width,height,maxSize,renderQuality);');
 html=replaceOnce(html,'  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,upload);',`  if(uploadPlan.resampled){
   const sampled=document.createElement('canvas');sampled.width=uploadPlan.width;sampled.height=uploadPlan.height;
   const ctx=sampled.getContext('2d');if(!ctx)throw Error('Photo display sampling canvas unavailable');
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(upload,0,0,sampled.width,sampled.height);upload=sampled;
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,upload);`);
 html=replaceOnce(html,'  asset.size=[width,height];asset.ready=true;renderStats.originalPhotoTexture=true;','  v9TextureMetrics.set(key,{key,quality:renderQuality,...uploadPlan});\n  asset.size=[width,height];asset.ready=true;renderStats.originalPhotoTexture=true;\n  asset.image=null;image.onload=null;image.onerror=null;');
 return html;
}
module.exports={apply,planSource};
if(require.main===module){const file=process.argv[2];if(!file)throw Error('Pass the index.html path');const before=fs.readFileSync(file,'utf8'),after=apply(before);fs.writeFileSync(file,after);console.log(JSON.stringify({file,beforeBytes:Buffer.byteLength(before),afterBytes:Buffer.byteLength(after),originalAssetsChanged:false}));}
