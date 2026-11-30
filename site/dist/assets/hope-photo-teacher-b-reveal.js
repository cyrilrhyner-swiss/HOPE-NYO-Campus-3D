/* The Block B teacher-room doorway shows a green masonry reveal behind a
   thin blue exterior casing. The finish depth is visually estimated. */
(function(root){'use strict';
 let initialized=false;
 function init(api){
  if(initialized||root.hopePhotoTeacherBReveal?.made?.length)return root.hopePhotoTeacherBReveal;
  if(!api?.meshes||!api.pushRuntimeMesh)return null;
  const prefix='EX-B-V11-TEACHERROOM-DOOR-',parts=['JAMB-8.55','JAMB-9.5','HEAD'];
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
  const sources=parts.map(part=>find(prefix+part)),wall=find('EX-B-V11-TEACHERROOM-WALL');
  if(sources.some(o=>!o)||!wall)return null;
  const bounds=o=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],o.raw[i+k]);b[k+3]=Math.max(b[k+3],o.raw[i+k]);}return b;};
  const sourceBounds=sources.map(bounds),x0=sourceBounds[0][0],x1=sourceBounds[0][3],outerDepth=.030,split=x0+outerDepth;
  // Exterior is the low-X porch face. Keep the exact combined casing envelope;
  // only its full-depth blue finish is divided into blue outer and green inner.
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
   o.col=[...col];o.v8Material=material;o.v14Building='B';o.hopePhotoTeacherBReveal=true;
   made.push(o.id);return o;
  }
  for(let i=0;i<sources.length;i++){
   const old=sources[i],b=sourceBounds[i],kind=['LOW','HIGH','HEAD'][i];
   const outer=portion(old,b,x0,split,'HOPE-PHOTO-B-TEACHER-BLUE-CASING-'+kind,old.col,old.v8Material??9);
   const inner=portion(old,b,split,x1,'HOPE-PHOTO-B-TEACHER-MINT-REVEAL-'+kind,wall.col,wall.v8Material??2);
   old.hidden=true;retired.push(old.id);records.push({source:old.id,bounds:b,inner:inner.id,outer:outer.id});
  }
  initialized=true;
  root.hopePhotoTeacherBReveal={made,retired,records,x0,x1,split,outerDepth,sources:['wa27_0009'],
   status:'Photo-observed green inner masonry reveal and blue exterior casing at the Block B teacher-room doorway. The outer 30 mm finish depth is visually estimated. The existing opening, combined casing envelope, wall, door leaves/hinges, furniture and saved camera records are unchanged.'};
  api.refresh?.();return root.hopePhotoTeacherBReveal;
 }
 root.HopePhotoTeacherBReveal={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
