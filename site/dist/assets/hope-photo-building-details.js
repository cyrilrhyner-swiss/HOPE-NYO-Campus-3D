// Corrections supported by the October kitchen photographs. The original
// roof shell remains blue on the outside; the indoor face is grey metal.
// WA0024 also shows real staggered brick ventilation on the rear wall.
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
  let rearVent=null;
  const rear=api.meshes.find(o=>o.id==='R28-KITCHEN-WALL-NORTH'&&!o.r28Retired&&!o.hidden&&o.raw?.length);
  if(rear&&typeof api.boxRaw==='function'&&!api.meshes.some(o=>o.id==='HOPE-PHOTO-KITCHEN-REAR-VENTED-WALL')){
   const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
   for(let i=0;i<rear.raw.length;i+=6)for(let j=0;j<3;j++){
    bounds[j]=Math.min(bounds[j],rear.raw[i+j]);bounds[j+3]=Math.max(bounds[j+3],rear.raw[i+j]);
   }
   const [x0,y0,z0,x1,y1,z1]=bounds;
   // Keep the exact current wall envelope. Only the photographed rear wall
   // is perforated; the side doorway and east window are separate meshes.
   // The bank set-out and brick spacing are photo estimates, not a survey.
   const bx0=x0+.60,bx1=x1-.60,by0=1.34,by1=2.06,upperBase=2.38,upperTop=Math.min(y1-.04,2.76);
   if(x1-x0>9&&upperTop-upperBase>.28&&z1-z0>.14&&z1-z0<.20){
    const raw=[],holes=[];
    const box=(a,b,c,d)=>{if(c-a>1e-6&&d-b>1e-6)raw.push(...api.boxRaw(a,b,z0,c,d,z1));};
    const rows=6,upperRows=4,bed=.012,brick=.26,pitch=.38;
    function perforatedBank(bottom,top,count){
     box(x0,bottom,bx0,top);box(bx1,bottom,x1,top);
     const rowPitch=(top-bottom)/count;
     for(let row=0;row<count;row++){
      const lo=bottom+row*rowPitch,hi=lo+rowPitch;
      box(bx0,lo,bx1,lo+bed);
      const offset=row%2?pitch/2:0;
      for(let x=bx0-pitch+offset;x<bx1;x+=pitch){
       const a=Math.max(bx0,x),b=Math.min(bx1,x+brick);
       if(b>a)box(a,lo+bed,b,hi);
       const ga=Math.max(bx0,x+brick),gb=Math.min(bx1,x+pitch);
       if(gb-ga>.02)holes.push({x0:ga,x1:gb,y0:lo+bed,y1:hi});
      }
     }
    }
    box(x0,y0,x1,by0);
    perforatedBank(by0,by1,rows);
    box(x0,by1,x1,upperBase);
    perforatedBank(upperBase,upperTop,upperRows);
    box(x0,upperTop,x1,y1);
    const color='#'+rear.col.map(c=>Math.round(Math.max(0,Math.min(1,c))*255).toString(16).padStart(2,'0')).join('');
    const wall=api.pushRuntimeMesh('HOPE-PHOTO-KITCHEN-REAR-VENTED-WALL',rear.cat,color,rear.alpha,raw,!!rear.roof,false);
    wall.v8Material=rear.v8Material;
    wall.hopePhotoBuildingDetail=true;wall.hopePhotoRearVent=true;
    // WA0024 shows the outer face as pale, weathered brick with grey joints.
    // Keep the wall object and its inside finish intact; this identifies only
    // its photographed outer plane for a renderer-side colour approximation.
    wall.hopeKitchenRearOuterZ=z1;
    // The same photograph shows a mint band immediately above the vents.
    // Continue the existing side-band height around this rear elevation.
    const band=api.pushRuntimeMesh('HOPE-PHOTO-KITCHEN-REAR-MINT-BAND',rear.cat,'#96c8a8',1,
     api.boxRaw(x0,2.15,z1+.003,x1,2.32,z1+.015),false,false);
    band.v8Material=2;band.hopePhotoBuildingDetail=true;
    // Retain the source for reversibility; its solid face would fill the gaps.
    rear.hidden=true;
    rearVent={source:'wa27_0024',sourceMesh:rear.id,bounds,bank:[bx0,by0,bx1,by1],rows,
     upperBank:[bx0,upperBase,bx1,upperTop],upperRows,holes,
     status:'Both banks flank the mint band in the passage photo. Bank sizes and brick spacing are visually estimated.'};
    root.hopePhotoKitchenRearVent=rearVent;
   }
  }
  // Teacher-room photos show the same green finish up to the roof. Their
  // lower walls were already painted, but the late upper-wall repair stopped
  // at the classroom boundaries, leaving these rear room spans as brick.
  // The recessed front teacher walls are already green; porch faces are left.
  const teacherUpper=[];
  if(typeof api.clipPolygon==='function')for(const [block,id,outer,inner,normal,z0,z1,side] of [
   ['A','EX-A-V9-OFFICE-CORRECTED-UPPER-WALL',58.93770903264467,58.75370903264467,-1,33.845,37.32,'REAR'],
   ['B','EX-B-HIGH-WALL-TRAPEZOIDS',21.854,21.67,-1,8.18,11.655,'REAR']
  ]){
   const source=api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
   if(!source)continue;
   const raw=[];
   for(let i=0;i+17<source.raw.length;i+=18){
    const tri=[0,6,12].map(j=>Array.from(source.raw.slice(i+j,i+j+6)));
    if(tri.some(v=>Math.abs(v[0]-outer)>.003))continue;
    const cut=api.clipPolygon(tri,[[2,z0,true],[2,z1,false],[1,3.18,true]]).inside;
    if(cut.length<3)continue;
    const poly=cut.map(v=>[inner,v[1],v[2],normal,0,0]);
    for(let j=1;j+1<poly.length;j++){
     const t=[poly[0],poly[j],poly[j+1]],cross=(t[1][1]-t[0][1])*(t[2][2]-t[0][2])-(t[1][2]-t[0][2])*(t[2][1]-t[0][1]);
     if(Math.abs(cross)<1e-10)continue;if(cross*normal<0)[t[1],t[2]]=[t[2],t[1]];
     for(const v of t)raw.push(...v);
    }
   }
   if(!raw.length)continue;
   const panel=api.pushRuntimeMesh('HOPE-PHOTO-'+block+'-TEACHER-UPPER-INTERIOR-'+side,'existing','#8ab58e',1,raw,false,false);
   panel.v8Material=2;panel.v14Building=block;panel.v36PhotoInterior=true;panel.hopePhotoBuildingDetail=true;
   teacherUpper.push({id:panel.id,source:id,outer,inner,normal,z0,z1});
  }
  root.hopePhotoTeacherUpperRepair={panels:teacherUpper,source:['wa27_0005','wa27_0006','wa27_0007','wa27_0009'],
   status:'Inside finish follows the exact existing upper-wall silhouette; exterior brick, roof and apertures are retained.'};
  initialized=true;
  if(typeof api.refresh==='function')api.refresh();
  return {initialized:true,source:'October kitchen interior and veranda photographs',pieces:prepared.map(p=>p.id),rearVent:rearVent?{source:rearVent.source,rows:rearVent.rows,openings:rearVent.holes.length}:null};
 }
 root.HopePhotoBuildingDetails={init};
 if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(window);
