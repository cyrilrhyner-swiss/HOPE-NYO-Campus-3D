// Corrections supported by the October kitchen photographs. The original
// roof shell remains blue on the outside; the indoor face is grey metal.
(function(root){
 'use strict';
 let initialized=false;
 function init(api){
  if(initialized)return {initialized:true};
  if(!api?.meshes||typeof api.pushRuntimeMesh!=='function')return {initialized:false};
  const targets=[
   ['R28-KITCHEN-ROOF','HOPE-PHOTO-KITCHEN-ROOF-UNDERSIDE'],
   ['R28-KITCHEN-VERANDA-ROOF','HOPE-PHOTO-KITCHEN-VERANDA-UNDERSIDE']
  ];
  const prepared=[];
  for(const [sourceId,id] of targets){
   const source=api.meshes.find(o=>o.id===sourceId&&!o.r28Retired&&!o.hidden&&o.raw?.length);
   if(!source)return {initialized:false,missing:sourceId};
   const raw=[];
   for(let k=0;k+17<source.raw.length;k+=18){
    // Copy only the existing downward-facing triangles, preserving footprint,
    // pitch, winding and normals. A 2 mm separation prevents z-fighting.
    if(source.raw[k+4]>-.8)continue;
    for(let j=0;j<18;j+=6){raw.push(source.raw[k+j],source.raw[k+j+1]-.002,source.raw[k+j+2],source.raw[k+j+3],source.raw[k+j+4],source.raw[k+j+5]);}
   }
   if(!raw.length)return {initialized:false,missing:sourceId+' underside'};
   prepared.push({id,raw});
  }
  for(const item of prepared){
   if(api.meshes.some(o=>o.id===item.id))continue;
   const underside=api.pushRuntimeMesh(item.id,'existing','#bbc1b7',1,item.raw,true,false);
   underside.v8Material=3;
   underside.hopePhotoBuildingDetail=true;
  }
  initialized=true;
  if(typeof api.refresh==='function')api.refresh();
  return {initialized:true,source:'October kitchen interior and veranda photographs',pieces:prepared.map(p=>p.id)};
 }
 root.HopePhotoBuildingDetails={init};
 if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(window);
