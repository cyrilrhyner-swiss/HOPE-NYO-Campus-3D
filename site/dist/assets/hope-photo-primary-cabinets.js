// October classroom photographs 5–7 show the cupboards in the corner
// beside the near window and perpendicular board, rather than under glazing.
(function(root){'use strict';
 let initialized=false;
 function init(api){
  if(initialized)return root.hopePhotoPrimaryCabinets;
  if(!api?.meshes||typeof api.pushRuntimeMesh!=='function')return null;
  const sources={
   P1:['R28-EXISTING-P1-cupboard'],
   P2:['R28-EXISTING-P2-cupboard','R28-EXISTING-P2-cupboard-panels','R28-EXISTING-P2-cupboard-handles']
  };
  const sourceById=new Map(api.meshes.filter(o=>!o.hidden&&o.raw?.length).map(o=>[o.id,o]));
  if([...sources.P1,...sources.P2].some(id=>!sourceById.has(id)))return null;
  const bnd=o=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],o.raw[i+j]);hi[j]=Math.max(hi[j],o.raw[i+j]);}return {lo,hi};};
  const rows=[
   {room:'P1',handle:'F83',parts:sources.P1,roomZ:[11.938603,19.925735],turn:false},
   {room:'P2',handle:'V43-P2-CUPBOARD',parts:sources.P2,roomZ:[20.125735,28.112868],turn:true},
   // P3's cupboard is visible in the October doorway photograph but was
   // omitted from the indicative CAD furniture. Reuse P1's estimated size.
   {room:'P3',handle:'HOPE-P3-CUPBOARD',parts:sources.P1,roomZ:[28.312868,36.3],turn:false,flip:true,copy:true}
  ],records=[];
  for(const row of rows){
   const body=sourceById.get(row.parts[0]),bb=bnd(body),cx=(bb.lo[0]+bb.hi[0])/2,cz=(bb.lo[2]+bb.hi[2])/2;
   const width=bb.hi[0]-bb.lo[0],depth=bb.hi[2]-bb.lo[2];
   const sizeX=row.turn?depth:width,sizeZ=row.turn?width:depth;
   // P3 is photographed from the opposite doorway: its cupboard is beside
   // the low-X window wall, in the low-Z corner before the first window.
   const x0=row.flip?15.2+.04:21.65-.04-sizeX,x1=x0+sizeX;
   const z0=row.flip?row.roomZ[0]+.04:row.roomZ[1]-.04-sizeZ,z1=z0+sizeZ,tx=(x0+x1)/2,tz=(z0+z1)/2;
   const made=[];
   for(const id of row.parts){
    const source=sourceById.get(id),raw=Array.from(source.raw);
    for(let i=0;i<raw.length;i+=6){const x=raw[i]-cx,z=raw[i+2]-cz,nx=raw[i+3],nz=raw[i+5];
     raw[i]=tx+(row.flip?-x:row.turn?z:x);raw[i+2]=tz+(row.flip?-z:row.turn?-x:z);
     if(row.flip){raw[i+3]=-nx;raw[i+5]=-nz;}else if(row.turn){raw[i+3]=nz;raw[i+5]=-nx;}
    }
    const suffix=id.slice(('R28-EXISTING-'+(row.copy?'P1':row.room)+'-').length),newId='HOPE-PHOTO-'+row.room+'-CORNER-'+suffix.toUpperCase();
    const o=api.pushRuntimeMesh(newId,source.cat,'#ffffff',source.alpha,raw,!!source.roof,!!source.photoOnly);
    o.col=Array.from(source.col);o.v8Material=source.v8Material;o.v28Furniture=true;o.v28Room=row.room;o.hopePhotoCabinet=true;
    made.push(o.id);if(!row.copy)source.hidden=true;
   }
   root.hopeR28Interiors?.setFurnitureFootprint?.(row.handle,row.room,[x0,z0,x1,z1]);
   records.push({room:row.room,handle:row.handle,source:row.parts.slice(),meshes:made,bounds:[x0,z0,x1,z1],height:[bb.lo[1],bb.hi[1]],rotated:row.turn,opposite:!!row.flip,added:!!row.copy});
  }
  // The old A45 schematic teacher table occupied the same corner. Move that
  // one table 450 mm inward so it cannot intersect the corrected P1 cupboard.
  let deskClearance=null;
  const desk=sourceById.get('R28-EXISTING-P1-teacher-desk');
  if(desk){
   const raw=Array.from(desk.raw),db=bnd(desk),dx=-.45;
   for(let i=0;i<raw.length;i+=6)raw[i]+=dx;
   const o=api.pushRuntimeMesh('HOPE-PHOTO-P1-TEACHER-DESK-CLEARANCE',desk.cat,'#ffffff',desk.alpha,raw,!!desk.roof,!!desk.photoOnly);
   o.col=Array.from(desk.col);o.v8Material=desk.v8Material;o.v28Furniture=true;o.v28Room='P1';o.hopePhotoCabinetClearance=true;desk.hidden=true;
   const bounds=[db.lo[0]+dx,db.lo[2],db.hi[0]+dx,db.hi[2]];
   root.hopeR28Interiors?.setFurnitureFootprint?.('A45','P1',bounds);
   deskClearance={source:desk.id,mesh:o.id,handle:'A45',translation:[dx,0,0],bounds,gapToCupboard:records[0].bounds[0]-bounds[2]};
  }
  initialized=true;
  root.hopePhotoPrimaryCabinets={records,deskClearance,source:['oct26_b_p1','oct26_b_p2','oct26_b_p3'],status:'Cupboard presence and corner placement follow the photographs and user correction. Sizes and 40 mm wall clearance are illustrative; P3 reuses P1 dimensions. Only the P1 teacher table is nudged 450 mm inward for physical clearance; its precise position remains estimated.'};
  api.refresh?.();return root.hopePhotoPrimaryCabinets;
 }
 root.HopePhotoPrimaryCabinets={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
