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
   {room:'P1',top:2.59,handle:'F83',parts:sources.P1,roomZ:[11.938603,19.925735],turn:false},
   {room:'P2',top:2.54,handle:'V43-P2-CUPBOARD',parts:sources.P2,roomZ:[20.125735,28.112868],turn:true},
   // P3's cupboard is visible in the October doorway photograph but was
   // omitted from the indicative CAD furniture. Reuse P1's estimated size.
   {room:'P3',top:2.39,handle:'HOPE-P3-CUPBOARD',parts:sources.P1,roomZ:[28.312868,36.3],turn:false,flip:true,copy:true}
  ],records=[];
  for(const row of rows){
   const body=sourceById.get(row.parts[0]),bb=bnd(body),cx=(bb.lo[0]+bb.hi[0])/2,cz=(bb.lo[2]+bb.hi[2])/2;
   const width=bb.hi[0]-bb.lo[0],depth=bb.hi[2]-bb.lo[2];
   const sizeX=row.turn?depth:width,sizeZ=row.turn?width:depth;
   // P3 is photographed from the opposite doorway: its cupboard is beside
   // the low-X window wall, in the low-Z corner before the first window.
   const x0=row.flip?15.2+.04:21.65-.04-sizeX,x1=x0+sizeX;
   const z0=row.flip?row.roomZ[0]+.04:row.roomZ[1]-.04-sizeZ,z1=z0+sizeZ,tx=(x0+x1)/2,tz=(z0+z1)/2;
   const made=[],trim=[];
   const heightScale=(row.top-bb.lo[1])/(bb.hi[1]-bb.lo[1]);
   for(const id of row.parts){
    const source=sourceById.get(id),raw=Array.from(source.raw);
    for(let i=0;i<raw.length;i+=6){const x=raw[i]-cx,z=raw[i+2]-cz,nx=raw[i+3],nz=raw[i+5];
     // The photographed cupboard head meets the adjacent glazing head in
     // P1/P3. P2 also has a full-height pair of timber doors (WA0015/16).
     raw[i+1]=bb.lo[1]+(raw[i+1]-bb.lo[1])*heightScale;
     raw[i]=tx+(row.flip?-x:row.turn?z:x);raw[i+2]=tz+(row.flip?-z:row.turn?-x:z);
     if(row.flip){raw[i+3]=-nx;raw[i+5]=-nz;}else if(row.turn){raw[i+3]=nz;raw[i+5]=-nx;}
    }
    const suffix=id.slice(('R28-EXISTING-'+(row.copy?'P1':row.room)+'-').length),newId='HOPE-PHOTO-'+row.room+'-CORNER-'+suffix.toUpperCase();
    const o=api.pushRuntimeMesh(newId,source.cat,'#ffffff',source.alpha,raw,!!source.roof,!!source.photoOnly);
    o.col=id===row.parts[0]?[.388,.537,.389]:Array.from(source.col);
    o.v8Material=source.v8Material;o.v28Furniture=true;o.v28Room=row.room;o.hopePhotoCabinet=true;
    made.push(o.id);if(!row.copy)source.hidden=true;
   }
   const front=row.flip?x1:x0,sign=row.flip?1:-1,floor=bb.lo[1];
   const panelRaw=[],railRaw=[],marks=[];
   function face(raw,back,depth,y0,y1,za,zb){
    const a=front+sign*back,b=front+sign*(back+depth);
    raw.push(...api.boxRaw(Math.min(a,b),y0,za,Math.max(a,b),y1,zb));
   }
   function part(suffix,raw,color,wood){
    const o=api.pushRuntimeMesh('HOPE-PHOTO-'+row.room+'-CUPBOARD-'+suffix,'details',color,1,raw,false,false);
    o.v28Furniture=true;o.v28Room=row.room;o.v14Building='B';o.v8Material=wood?8:9;
    if(wood)o.hopeCupboardTimber=true;
    trim.push(o.id);
   }
   const near=z0+.027,far=z1-.027;
   if(row.room!=='P2'){
    // Timber face, narrow side stiles and two horizontal rails seen on the
    // near cupboard doors in the October P1 and P3 photographs.
    face(panelRaw,0,.008,floor+.048,row.top-.055,near,far);
    const thickness=.021;
    for(const z of [near,far-thickness])face(railRaw,.008,.008,floor+.049,row.top-.055,z,z+thickness);
    for(const level of [.025,.33,.66,.972]){
     const y=floor+.055+level*(row.top-floor-.14);
     face(railRaw,.009,.008,y,y+.023,near+.015,far-.015);
     if(level===.33||level===.66)for(let i=0;i<6;i++){
      const z=near+.050+(far-near-.1)*i/5;
      face(marks,.017,.002,y+.008,y+.013,z,z+.005);
     }
    }
    part('TIMBER-DOOR',panelRaw,'#a57851',true);part('TIMBER-RAILS',railRaw,'#8e6542',true);
    part('FASTENERS',marks,'#514030',false);
   }else{
    // P2 already has two projecting timber leaves and working-side handles.
    // Its top rail ties the separate door faces together visually.
    face(railRaw,.012,.006,row.top-.05,row.top-.022,near,far);
    part('HEAD-RAIL',railRaw,'#8e694c',true);
   }
   root.hopeR28Interiors?.setFurnitureFootprint?.(row.handle,row.room,[x0,z0,x1,z1]);
   records.push({room:row.room,handle:row.handle,source:row.parts.slice(),meshes:made,bounds:[x0,z0,x1,z1],height:[floor,row.top],trim,rotated:row.turn,opposite:!!row.flip,added:!!row.copy});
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
  root.hopePhotoPrimaryCabinets={records,deskClearance,source:['oct26_b_p1','oct26_b_p2','oct26_b_p3','wa27_0015','wa27_0016'],status:'Cupboard presence and corner placement follow the photographs and user correction. Head heights are estimated from adjacent window heads; the 40 mm wall clearance and furniture footprints are approximate. P3 reuses the P1 plan dimensions. Only the P1 teacher table is nudged 450 mm inward for physical clearance; its precise position remains estimated.'};
  api.refresh?.();return root.hopePhotoPrimaryCabinets;
 }
 root.HopePhotoPrimaryCabinets={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
