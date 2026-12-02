// Block B courtyard borders and the photographed concrete plinth.
(function (root) {
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 if(!scene || root.hopePhotoFinalBlockB) return;
 const sources=['bRear','p_0518_0053','p_0518_0047','p_0518_0063','oct26_a_overview'];
 const look=id=>scene.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
 const lawn=look('V25-COURTYARD-IRREGULAR-LAWN-SURFACES');
 if(!lawn) return;
 const created=[];
 function mesh(id,cat,color,raw,material) {
  const o=scene.pushRuntimeMesh(id,cat,color,1,raw,false,false);
  o.v8Material=material;
  created.push(id);
  return o;
 }

 // WA0059 sees the full garden end square on. WA0082 shows the same
 // worn gray finish wrapping along the courtyard, corroborated by the
 // flanking woodland and entrance-end photos. Seat both samples on the
 // existing vertical faces and leave the cap and apron at their levels.
 const foundation=look('EX-Bfoundation');
 let plinth=null;
 if(foundation&&scene.replaceMesh){
  const raw=foundation.raw,cap=[],end=[],sides=[];
  let xmin=Infinity,xmax=-Infinity,bottom=Infinity,top=-Infinity;
  for(let i=0;i<raw.length;i+=6){
   xmin=Math.min(xmin,raw[i]);xmax=Math.max(xmax,raw[i]);
   bottom=Math.min(bottom,raw[i+1]);top=Math.max(top,raw[i+1]);
  }
  for(let i=0;i<raw.length;i+=18){
   const face=Math.abs(raw[i+4])>.9?cap:raw[i+5]>.9?end:sides;
   face.push(...raw.slice(i,i+18));
  }
  if(cap.length===72&&end.length===36&&sides.length===108){
   const apron=look('EX-B-V30-END-LOW-APRON-RETURN');
   let apronTop=-Infinity,apronJoin=null;
   if(apron)for(let i=1;i<apron.raw.length;i+=6)apronTop=Math.max(apronTop,apron.raw[i]);
   if(bottom-apronTop>0&&bottom-apronTop<.02){
    // May 0053 and 0057 show the office-end riser seated on the apron.
    for(let i=1;i<end.length;i+=6)if(end[i]===bottom)end[i]=apronTop;
    apronJoin={apron:apron.id,y:apronTop};
   }
   const faces=[
    ['end',end,'blockBPlinthEnd',[xmax-xmin,top-bottom]],
    ['sides',sides,'blockBPlinthSide',[13.60,top-bottom]]
   ];
   const ids=faces.map(([name,triangles,swatch,repeat])=>{
    const o=mesh('HOPE-PHOTO-B-PLINTH-'+name.toUpperCase(),foundation.cat,'#828580',triangles,2);
    o.v14Building='B';o.hopeSurfaceSwatch=swatch;o.hopeRoomRepeat=repeat;
    return o.id;
   });
   scene.replaceMesh(foundation,cap);delete foundation.pickBounds;
   plinth={meshes:ids,foundation:foundation.id,height:top-bottom,apronJoin,
    sources:['p_0520_0059','p_0520_0082','p_0520_0084','p_0520_0081','p_0518_0053','p_0518_0057']};
  }
 }

 // Photo 42 and the close end views show low edging just outside the walk.
 // Keep the openings between the current lawn islands clear.
 const ranges=[[9.55,15.80],[21.24,25.67],[30.16,34.06]];
 const foliage=[[],[],[]],edgeY=lawn.raw[1],count=9;
 const insideLawn=(x,z)=>{
  const side=(a,b,c,d)=>(c-a)*(z-b)-(d-b)*(x-a);
  for(let i=0;i<lawn.raw.length;i+=18){
   const r=lawn.raw, a=side(r[i],r[i+2],r[i+6],r[i+8]);
   const b=side(r[i+6],r[i+8],r[i+12],r[i+14]),c=side(r[i+12],r[i+14],r[i],r[i+2]);
   if((a>=-1e-7&&b>=-1e-7&&c>=-1e-7)||(a<=1e-7&&b<=1e-7&&c<=1e-7))return true;
  }
  return false;
 };
 function tri(raw,a,b,c,n){raw.push(...a,...n,...b,...n,...c,...n);}
 for(const [start,end] of ranges){
  for(let i=0;start+i*.28<=end;i++){
   const x=23.36+.09*Math.sin(i*2.127),z=start+i*.28;
   const r=.174+.021*Math.cos(i*3.1),h=.156+.035*Math.sin(i*5.3);
   if(!insideLawn(x,z) || !insideLawn(x-r,z) || !insideLawn(x+r,z))continue;
   const ring=Array.from({length:count},(_,j)=>{
    const a=j*Math.PI*2/count,rr=r*(.87+.13*Math.cos(j*1.6+i));
    return [x+rr*Math.cos(a),edgeY+.02+h*(.34+.07*Math.sin(j+i)),z+rr*Math.sin(a)];
   });
   if(!ring.every(p=>insideLawn(p[0],p[2])))continue;
   const top=[x-.017,edgeY+h,z+.015],raw=foliage[i%foliage.length];
   for(let j=0;j<count;j++){
    const a=ring[j], b=ring[(j+1)%count], angle=(j+.5)*Math.PI*2/count;
    const n=[.46*Math.cos(angle),.888,.46*Math.sin(angle)],out=[Math.cos(angle),0,Math.sin(angle)];
    tri(raw,top,b,a,n);
    scene.addQuad(raw,[a[0],edgeY,a[2]],[b[0],edgeY,b[2]],b,a,out);
   }
  }
 }
 foliage.forEach((raw,i)=>{
  if(!raw.length)return;
  const o=mesh('HOPE-PHOTO-B-COURTYARD-EDGE-'+i,'details',['#859741','#a0a44a','#788e3b'][i],raw,5);
  o.v9Planting=true;
 });

 // The May 47 and 63 ground-plane projections agree on grass in front of
 // the B-side islands. May 63 shows the worn diagonal crossing its tip.
 // The October reverse view also shows turf beyond that crossing. The
 // contour is approximate because the ground slope and seasonal wear vary.
 // Sections contain [z, left x, right x] on the current lawn elevation.
 const courtGrass=[
  [[10.55,27.81,28.12],[10.82,27.60,28.46],[11.18,27.47,28.83],
   [11.35,27.63,29.13],[11.67,27.33,29.20],[12.12,27.19,29.48],
   [12.74,27.36,30.09],[13.12,27.29,30.63],[13.59,27.46,30.49],
   [14.07,27.63,31.05],[14.48,27.55,31.13],[14.87,27.75,31.10],
   [15.24,27.72,30.81],[15.69,27.84,30.72],[16.04,27.97,30.14],
   [16.45,27.93,30.02],[16.94,28.08,29.51],[17.36,28.17,29.22],
   [17.61,28.26,29.06],[17.97,28.35,28.71],[18.11,28.46,28.62]],
  [[17.62,31.79,32.00],[17.89,31.20,32.26],[18.23,31.00,32.47],
   [18.54,30.72,32.34],[18.93,30.39,32.73],[19.30,30.16,32.80],
   [19.54,29.81,33.01],[19.83,29.53,33.12],[20.03,29.44,32.74],
   [20.15,29.61,32.37],[20.24,30.06,31.87]]
 ];
 // Extend the current surface so both renderers can use its existing worn
 // grass finish and blend the entire outline into one world-space wear mask.
 const turf=Array.from(lawn.raw);
 for(const sections of courtGrass){
  for(let i=1;i<sections.length;i++){
   const [za,la,ra]=sections[i-1],[zb,lb,rb]=sections[i];
   scene.addQuad(turf,[la,edgeY,za],[lb,edgeY,zb],[rb,edgeY,zb],[ra,edgeY,za],[0,1,0]);
  }
 }
 scene.replaceMesh(lawn,turf);
 root.hopePhotoFinalBlockB={sources,ranges,created,courtGrass,plinth};
 scene.refresh();
})(window);
