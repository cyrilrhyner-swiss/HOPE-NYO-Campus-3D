/* The October and May passage photographs show paint rising to the workshop
   roof, a mint strip behind RT02 and a dark overhead cable across the gap.
   Paint and cable set-out are visual estimates. */
(function(root){'use strict';
 let report=null;
 function init(api){
  if(report)return report;
  if(!api?.meshes||!api.addQuad||!api.pushRuntimeMesh)return {initialized:false};
  const corners=api.meshes.filter(o=>/^R28-V36-STORE-CORNER-/.test(o.id)&&!o.hidden&&o.raw?.length);
  const roof=api.meshes.find(o=>o.id==='R28-STORAGE-ROOF'&&!o.hidden&&o.raw?.length);
  if(corners.length!==4||!roof)return {initialized:false,reason:'Storage source corners/roof unavailable'};
  // Read the underside plane from the retained roof; no roof or wall vertices
  // are changed, and the new paint follows future changes to this roof plane.
  let plane=null;
  for(let i=0;i+17<roof.raw.length;i+=18){
   if(roof.raw[i+4]>-.8)continue;
   const p=Array.from(roof.raw.slice(i,i+3)),n=Array.from(roof.raw.slice(i+3,i+6));
   plane={p,n};break;
  }
  if(!plane)return {initialized:false,reason:'Storage roof underside unavailable'};
  const roofY=(x,z)=>plane.p[1]-(plane.n[0]*(x-plane.p[0])+plane.n[2]*(z-plane.p[2]))/plane.n[1];
  const bounds=o=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],o.raw[i+j]);hi[j]=Math.max(hi[j],o.raw[i+j]);}return {lo,hi};};
  const boxes=corners.map(o=>({o,...bounds(o)}));
  if(boxes.some(b=>roofY(b.lo[0],b.lo[2])<b.hi[1]||roofY(b.hi[0],b.hi[2])>b.hi[1]+.6))return {initialized:false,reason:'Storage roof/corner levels differ from expected structure'};
  const color=o=>'#'+o.col.map(n=>Math.round(n*255).toString(16).padStart(2,'0')).join('');
  const added=[];
  function slopedPaint(id,x0,y0,z0,x1,z1,source){
   const y=(x,z)=>roofY(x,z)-.002,raw=[],a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y(x1,z0),z0],d=[x0,y(x0,z0),z0],e=[x0,y0,z1],f=[x1,y0,z1],g=[x1,y(x1,z1),z1],h=[x0,y(x0,z1),z1];
   api.addQuad(raw,a,b,c,d,[0,0,-1]);api.addQuad(raw,f,e,h,g,[0,0,1]);
   api.addQuad(raw,e,a,d,h,[-1,0,0]);api.addQuad(raw,b,f,g,c,[1,0,0]);
   api.addQuad(raw,d,c,g,h,plane.n.map(n=>-n));api.addQuad(raw,e,f,b,a,[0,-1,0]);
   const o=api.pushRuntimeMesh(id,'existing',color(source),1,raw,false,false);
   o.v8Material=source.v8Material??2;o.v49Storage=true;o.hopePhotoStorageBands=true;added.push(o.id);return o;
  }
  for(let i=0;i<boxes.length;i++){
   const b=boxes[i];slopedPaint('HOPE-PHOTO-STORAGE-CORNER-TOP-'+i,b.lo[0],b.hi[1]-.004,b.lo[2],b.hi[0],b.hi[2],b.o);
  }
  // Only the photographed wall is changed. This thin paint layer follows its
  // existing exterior surface and stops above the retained black plinth.
  const west=Math.min(...boxes.map(b=>b.lo[0])),pierZ=4.25,pierWidth=.20;
  slopedPaint('HOPE-PHOTO-STORAGE-RT02-WALL-PIER',west,.13,pierZ-pierWidth/2,west+.006,pierZ+pierWidth/2,corners[0]);
  // Use the underside at the projecting edge, including its slope. Tag just
  // the west wall, its infill, and the painted uprights and corner returns.
  const edge=bounds(roof).lo;
  const eave=[edge[0],roofY(edge[0],edge[2]),edge[2],-plane.n[2]/plane.n[1]];
  if(edge[0]<west&&eave.every(Number.isFinite)){
   for(const o of api.meshes){
    if(o.hidden||!o.raw?.length)continue;
    if(o.id==='R28-STORAGE-WALL-L'||o.id==='V55-STORAGE-ROOF-WALL-INFILL-LEFT'||
       o.id==='HOPE-PHOTO-STORAGE-RT02-WALL-PIER'||
       ((o.id.startsWith('R28-V36-STORE-CORNER-')||o.id.startsWith('HOPE-PHOTO-STORAGE-CORNER-TOP-'))&&
        Math.abs(bounds(o).lo[0]-west)<.001))o.hopeStorageEave=eave;
   }
  }
  // The dark span and the finer line underneath are visible in May 0069.
  // The October photographs show the same main span below the rain collector
  // in the frame. Anchor it to the high masonry and under the storage eave.
  const classroom=api.meshes.find(o=>o.id==='EX-Awall'&&!o.hidden&&o.raw?.length);
  let overheadSpan=null;
  if(classroom&&api.v17TubeRaw){
   const wall=bounds(classroom);
   const rear=Math.max(...boxes.map(b=>b.hi[2]));
   const x=wall.lo[0]+1.27,z=rear+.004;
   const classroomEnd=[x,wall.hi[1]+.08,wall.lo[2]-.005];
   const workshopEnd=[x,roofY(x,z)-.060,z];
   const gap=classroomEnd[2]-workshopEnd[2];
   if(gap>1.9&&gap<2.3&&x>west&&workshopEnd[1]>2.8){
    const paths=[];
    for(const [suffix,segments,sides,radius,sag,lateral] of [['MAIN',12,8,.016,.185,0],['LOWER',10,6,.004,.246,.025]]){
     const points=Array.from({length:segments+1},(_,i)=>{
      const t=i/segments,curve=4*t*(1-t);
      return [x+lateral*curve,classroomEnd[1]+(workshopEnd[1]-classroomEnd[1])*t-sag*curve,classroomEnd[2]-gap*t];
     });
     const id='HOPE-PHOTO-STORAGE-OVERHEAD-CABLE-'+suffix;
     const o=api.pushRuntimeMesh(id,'details',suffix==='MAIN'?'#262723':'#505149',1,api.v17TubeRaw(points,radius,sides),false,false);
     o.v8Material=9;o.hopePhotoStorageCable=true;
     paths.push({id,points,radius,sag,lateral});
    }
    overheadSpan={sources:['oct26_passage','oct26_storage_tank','oct26_a_corner','p_0520_0069'],classroomEnd,workshopEnd,gap,paths,
     status:'Visible span only. Anchor locations, line thickness and sag are estimated from the original views. Function and concealed routing are unknown.'};
   }
  }
  report={initialized:true,sources:['oct26_passage','oct26_storage_tank','oct26_storage_wide'],
   retained:corners.map(o=>o.id).concat(roof.id),created:added,
   cornerTop:'Retained roof underside, with a 2 mm clearance',
   tankWallPier:{axis:'z',center:pierZ,width:pierWidth,wall:'storage west exterior'},
   overheadSpan,
   status:'Photographed green paint continued to the roof; one photographed strip behind RT02 added. The extra strip position/width remain photo estimates. Roof, masonry, openings, tank and saved views are unchanged.'};
  root.hopePhotoStorageBands=report;api.refresh?.();return report;
 }
 root.HopePhotoStorageBands={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
