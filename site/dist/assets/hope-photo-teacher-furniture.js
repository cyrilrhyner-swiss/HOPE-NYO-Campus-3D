/* Teacher-room furniture: B photos show a low dark corner cabinet and a
   separate white refrigerator; A shows the bench on the aisle side of its
   long table. Positions remain photo estimates. */
(function(root){'use strict';
 let initialized=false;
 function init(api){
  if(initialized)return root.hopePhotoTeacherFurniture;
  const interiors=root.hopeR28Interiors;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.boxRaw||!interiors?.setFurnitureFootprint)return null;
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length),bounds=raw=>{const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<raw.length;i+=6)for(let j=0;j<3;j++){b[j]=Math.min(b[j],raw[i+j]);b[j+3]=Math.max(b[j+3],raw[i+j]);}return b;};
  const fridge=find('R28-EXISTING-teacher_B-fridge'),table=find('R28-EXISTING-teacher_B-tv-table'),desk=find('R28-EXISTING-teacher_B-teacher-table'),electronics=find('R28-EXISTING-teacher_B-electronics'),chairs=find('R28-EXISTING-teacher_B-adult-chair');
  if(!fridge||!table||!desk||!electronics||!chairs||electronics.raw.length!==648||chairs.raw.length!==3456)return null;
  const inventory=interiors.getInventory(),byHandle=Object.fromEntries(inventory.map(x=>[x.handle,x]));
  if(['9F9','9FA','9FB','9FC','9FD','9FE','9FF','A00'].some(h=>byHandle[h]?.room!=='teacher_B'))return null;
  const made=[],retired=[],items=[],norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);};
  function emit(id,raw,col,material=2){const o=api.pushRuntimeMesh(id,'details',col,1,raw,false,false);o.v8Material=material;o.v28Furniture=true;o.v28Room='teacher_B';o.v14Building='B';o.hopePhotoTeacherFurniture=true;made.push(id);return o;}
  const color=o=>'#'+o.col.map(c=>Math.round(Math.max(0,Math.min(1,c))*255).toString(16).padStart(2,'0')).join('');
  const retire=o=>{o.hidden=true;retired.push(o.id);};
  function relocate(handle,raw,kind,collision=true){const b=bounds(raw),footprint=[b[0],b[2],b[3],b[5]];interiors.setFurnitureFootprint(handle,'teacher_B',footprint,collision);items.push({handle,kind,footprint,height:[b[1],b[4]],collision});return b;}
  // Preserve the real fridge's dimensions. It belongs in the rear-wall group,
  // rather than replacing the quite different low dark object at the window.
  const fridgeRaw=Array.from(fridge.raw);for(let i=0;i<fridgeRaw.length;i+=6){fridgeRaw[i]+=2.01;fridgeRaw[i+2]-=1.17;}
  emit('HOPE-PHOTO-B-TEACHER-REAR-FRIDGE',fridgeRaw,color(fridge),fridge.v8Material);retire(fridge);const fb=relocate('9FC',fridgeRaw,'existing white refrigerator');
  // Two pale doors and their horizontal separation are visible in 20/21.
  const doors=[];for(const [lo,hi]of [[fb[1]+.025,fb[1]+.88],[fb[1]+.90,fb[4]-.02]])doors.push(...api.boxRaw(fb[0]-.006,lo,fb[2]+.012,fb[0]-.001,hi,fb[5]-.012));
  emit('HOPE-PHOTO-B-TEACHER-FRIDGE-DOORS',doors,'#d0d0c6');
  const seam=api.boxRaw(fb[0]-.008,fb[1]+.882,fb[2]+.014,fb[0]-.006,fb[1]+.899,fb[5]-.014);emit('HOPE-PHOTO-B-TEACHER-FRIDGE-SEAM',seam,'#737c75');
  // Both 20 and 21 show TV, fridge, then desk. The prior schematic layout
  // reversed that order. Keep each real item's identity and form together.
  const tvMap=raw=>{const out=Array.from(raw),s=1/1.3;for(let i=0;i<out.length;i+=6){const x=out[i],z=out[i+2],nx=out[i+3],ny=out[i+4],nz=out[i+5];out[i]=21.44-(z-8.40);out[i+2]=10.35+(x-19.05)*s;const n=norm([-nz,ny,nx/s]);out.splice(i+3,3,...n);}return out;};
  const tableRaw=tvMap(table.raw);
  // Both furniture views show a bowed table edge and the rail below it.
  // Keep the mapped envelope and tabletop height that seat the TV.
  const [front,floor,z0,back,y1,z1]=bounds(tableRaw);
  const y0=bounds(tableRaw.slice(0,216))[1], bow=.105, strips=12;
  const topRaw=[],legsAndRail=[];
  const point=(i,y,rear=false)=>{
   const t=i/strips;
   return [rear?back:front+bow*(2*t-1)**2,y,z0+(z1-z0)*t];
  };
  for(let i=0;i<strips;i++){
   const a=point(i,y0),b=point(i+1,y0),c=point(i+1,y1),d=point(i,y1);
   api.addQuad(topRaw,d,c,point(i+1,y1,true),point(i,y1,true),[0,1,0]);
   api.addQuad(topRaw,a,point(i,y0,true),point(i+1,y0,true),b,[0,-1,0]);
   api.addQuad(topRaw,a,b,c,d,norm([a[2]-b[2],0,b[0]-a[0]]));
  }
  api.addQuad(topRaw,point(strips,y0,true),point(0,y0,true),point(0,y1,true),point(strips,y1,true),[1,0,0]);
  api.addQuad(topRaw,point(0,y0,true),point(0,y0),point(0,y1),point(0,y1,true),[0,0,-1]);
  api.addQuad(topRaw,point(strips,y0),point(strips,y0,true),point(strips,y1,true),point(strips,y1),[0,0,1]);
  for(let i=216;i<tableRaw.length;i+=216){
   const leg=tableRaw.slice(i,i+216);
   if(bounds(leg)[0]<front+.001){
    for(let j=0;j<leg.length;j+=6)leg[j]+=bow;
   }
   legsAndRail.push(...leg);
  }
  legsAndRail.push(...api.boxRaw(front+bow+.011,floor+.12,z0+.022,front+bow+.036,floor+.16,z1-.022));
  emit('HOPE-PHOTO-B-TEACHER-REAR-TV-TABLE',topRaw,'#704b34',6);
  emit('HOPE-PHOTO-B-TEACHER-REAR-TV-TABLE-LEGS-AND-RAIL',legsAndRail,'#ad7948',6);
  retire(table);relocate('9FD',tableRaw,'existing television table');
  const translated=(raw,dz)=>{const out=Array.from(raw);for(let i=0;i<out.length;i+=6)out[i+2]+=dz;return out;};
  const deskRaw=translated(desk.raw,-2.35);
  // The photographed desk has a dark timber top and a pale metal frame.
  emit('HOPE-PHOTO-B-TEACHER-DESK-TOP',deskRaw.slice(0,216),'#78503d',6);emit('HOPE-PHOTO-B-TEACHER-DESK-FRAME',deskRaw.slice(216),'#d1d3c6',9);retire(desk);relocate('9F9',deskRaw,'existing teacher desk');
  const tvRaw=tvMap(electronics.raw.slice(0,216)),laptopRaw=translated(electronics.raw.slice(216,432),-2.35),printerRaw=translated(electronics.raw.slice(432),-2.35),electronicsRaw=[...tvRaw,...laptopRaw,...printerRaw];
  emit('HOPE-PHOTO-B-TEACHER-ELECTRONICS',electronicsRaw,color(electronics),electronics.v8Material);retire(electronics);relocate('9FE',tvRaw,'existing television',false);
  relocate('9FF',laptopRaw,'existing laptop',false);relocate('A00',printerRaw,'existing printer',false);
  // Preserve both chair forms, placing them beside the corrected desk rather
  // than leaving either in the fridge/TV group or embedded in another item.
  const chairRaw=[...translated(chairs.raw.slice(0,1728),-1.02),...translated(chairs.raw.slice(1728),-.30)];
  emit('HOPE-PHOTO-B-TEACHER-CHAIRS',chairRaw,color(chairs),chairs.v8Material);retire(chairs);relocate('9FA',chairRaw.slice(0,1728),'existing front chair');relocate('9FB',chairRaw.slice(1728),'existing rear chair');
  // Photo 19 shows a separate low dark rectangular object below the shelf in
  // the entrance-window corner. Its function is not identifiable in the photo.
  const cabinet=api.boxRaw(18.86,.135,11.04,19.38,.765,11.60),top=api.boxRaw(18.855,.765,11.035,19.385,.789,11.605);
  emit('HOPE-PHOTO-B-TEACHER-LOW-DARK-CABINET',cabinet,'#252e2b');emit('HOPE-PHOTO-B-TEACHER-LOW-CABINET-TOP',top,'#484f4a');
  relocate('HOPE-B-TEACHER-LOW-CABINET',[...cabinet,...top],'low dark cabinet; function unconfirmed');
  if(api.entities?.officeB)api.entities.officeB.desc='Teacher desk and chairs, a white refrigerator and TV at the rear wall, and a separate low dark cabinet below the entrance-side window shelf. Locations and dimensions are photo-informed estimates.';
  const teacherA={source:'wa27_0005',items:[],status:'Original A furniture retained; exact source geometry required for the bounded side-order correction.'};
  const aTable=find('R28-EXISTING-teacher_A-teacher-table'),aBench=find('R28-EXISTING-teacher_A-bench'),aSmall=find('R28-EXISTING-teacher_A-small-items');
  if(aTable&&aBench&&aSmall&&aTable.raw.length===1080&&aBench.raw.length===1080&&aSmall.raw.length===648&&['A01','A02','A06','A07','A08'].every(h=>byHandle[h]?.room==='teacher_A')){
   // WA0005 shows table at image-left, bench immediately to its right and
   // an aisle along the door/window wall. Swap their sides inside the same
   // combined footprint. Lengths, heights, forms and the 0.25 m gap remain.
   const moveX=(raw,dx)=>{const out=Array.from(raw);for(let i=0;i<out.length;i+=6)out[i]+=dx;return out;};
   const aEmit=(id,raw,old)=>{const o=emit(id,raw,color(old),old.v8Material);o.v28Room='teacher_A';o.v14Building='A';return o;};
   const aPlace=(handle,raw,kind,collision=true)=>{const b=bounds(raw),footprint=[b[0],b[2],b[3],b[5]];interiors.setFurnitureFootprint(handle,'teacher_A',footprint,collision);teacherA.items.push({handle,kind,footprint,height:[b[1],b[4]],collision});};
   const aTableRaw=moveX(aTable.raw,.53),aBenchRaw=moveX(aBench.raw,-.90);
   aEmit('HOPE-PHOTO-A-TEACHER-TABLE',aTableRaw,aTable);retire(aTable);aPlace('A01',aTableRaw,'existing long table');
   aEmit('HOPE-PHOTO-A-TEACHER-AISLE-BENCH',aBenchRaw,aBench);retire(aBench);aPlace('A02',aBenchRaw,'existing aisle-side bench');
   // The first two source boxes are the table bowls (A06/A07). Carry them
   // with their table; leave the bookshelf item A08 exactly where it was.
   const aSmallRaw=[...moveX(aSmall.raw.slice(0,432),.53),...aSmall.raw.slice(432)];
   aEmit('HOPE-PHOTO-A-TEACHER-SMALL-ITEMS',aSmallRaw,aSmall);retire(aSmall);
   aPlace('A06',aSmallRaw.slice(0,216),'existing table bowl',false);aPlace('A07',aSmallRaw.slice(216,432),'existing table bowl',false);
   teacherA.status='Table/bench side order follows WA0005. Combined footprint, dimensions, forms and counts are retained; absolute positions remain visual estimates. The bookshelf, its item, shell, openings, services and all camera records are unchanged.';
   if(api.entities?.officeA)api.entities.officeA.desc='Long table and bowls, with the bench on its aisle side along the door/window wall, plus the existing bookshelf and globe. Side order follows the October 2026 photo; exact locations and dimensions remain estimates.';
  }
  initialized=true;root.hopePhotoTeacherFurniture={made,retired,items,teacherA,sources:['wa27_0005','wa27_0006','wa27_0007','wa27_0009'],status:'Separate low dark cabinet and white fridge confirmed across the B photographs. A table/bench side order follows WA0005 within the prior combined footprint. Exact positions and dimensions remain visual estimates. Existing handles, object forms and collision roles, shell, services and saved cameras are retained.'};api.refresh?.();return root.hopePhotoTeacherFurniture;
 }
 root.HopePhotoTeacherFurniture={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
