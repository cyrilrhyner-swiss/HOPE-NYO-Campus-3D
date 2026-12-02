/* Primary 3's doorway photograph shows a green masonry reveal behind the
   exterior blue casing. Finish depth is a visual estimate, not a new opening. */
(function(root){'use strict';
 let initialized=false;
 function init(api){
  if(initialized||root.hopePhotoPrimary3Reveal?.made?.length)return root.hopePhotoPrimary3Reveal;
  if(!api?.meshes||!api.pushRuntimeMesh)return null;
  const prefix='EX-B-V11-REAR-DOOR-2-WALL-',parts=['FRAME-LOW','FRAME-HIGH','FRAME-HEAD'];
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
  const sources=parts.map(part=>find(prefix+part)),reveal=find(prefix+'REVEALS');
  if(sources.some(o=>!o)||!reveal)return null;
  const bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[i+k]);b[k+3]=Math.max(b[k+3],o.raw[i+k]);}return b;};
  const sourceBounds=sources.map(bounds),x0=sourceBounds[0][0],x1=sourceBounds[0][3],outerDepth=.030,split=x1-outerDepth;
  // Guard the actual full-wall-depth blue casings found in the current scene.
  // Leaf geometry, its hinge, the wall and the green structural reveal stay exact.
  if(!(x1-x0>.20&&x1-x0<.30)||sourceBounds.some(b=>Math.abs(b[0]-x0)>1e-5||Math.abs(b[3]-x1)>1e-5))return null;
  const made=[],retired=[],records=[];
  function portion(old,b,lo,hi,id,col,material){
   const raw=Array.from(old.raw),scale=(hi-lo)/(b[3]-b[0]);
   for(let i=0;i<raw.length;i+=6){
    raw[i]=lo+(raw[i]-b[0])*scale;
    const n=[raw[i+3]/scale,raw[i+4],raw[i+5]],length=Math.hypot(...n)||1;
    for(let k=0;k<3;k++)raw[i+3+k]=n[k]/length;
   }
   const o=api.pushRuntimeMesh(id,old.cat,'#ffffff',old.alpha,raw,!!old.roof,!!old.photoOnly);
   o.col=[...col];o.v8Material=material;o.v14Building='B';o.hopePhotoPrimary3Reveal=true;
   made.push(o.id);return o;
  }
  for(let i=0;i<sources.length;i++){
   const old=sources[i],b=sourceBounds[i],kind=parts[i].replace('FRAME-','');
   // This deep threshold is seen in exterior daylight in oct26_b_p3.
   // The lintel and both jambs share the pale painted plaster of that reveal.
   const inner=portion(old,b,x0,split,'HOPE-PHOTO-B3-REAR-DOOR-MINT-REVEAL-'+kind,[.775,.917,.736],reveal.v8Material??2);
   inner.hopePrimary3Plaster=true;
   const outer=portion(old,b,split,x1,'HOPE-PHOTO-B3-REAR-DOOR-BLUE-CASING-'+kind,old.col,old.v8Material??9);
   old.hidden=true;retired.push(old.id);records.push({source:old.id,bounds:b,inner:inner.id,outer:outer.id});
  }
  initialized=true;
  root.hopePhotoPrimary3Reveal={made,retired,records,x0,x1,split,outerDepth,sources:['oct26_b_p3'],
   status:'Photo-observed green inner masonry reveal and exterior blue casing. The outer 30 mm finish depth is a visual estimate. Existing opening, full combined frame envelope, wall geometry, door leaves/hinges and source camera records are unchanged.'};
  api.refresh?.();return root.hopePhotoPrimary3Reveal;
 }
 root.HopePhotoPrimary3Reveal={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
