// Block B courtyard borders from the May views.
(function (root) {
 'use strict';
 const scene=root.hopePhotoCorrectionScene;
 if(!scene || root.hopePhotoFinalBlockB) return;
 const sources=['bRear','p_0518_0053'];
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

 root.hopePhotoFinalBlockB={sources,ranges,created};
 scene.refresh();
})(window);
