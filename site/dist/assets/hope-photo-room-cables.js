/* Visible room wiring, checked against October classroom/teacher-room photos.
   These are appearance details; routes and dimensions are photo estimates. */
(function(root){'use strict';
 let done=false;
 function init(api){
  if(done)return {initialized:true};
  if(!api?.meshes||!api.pushRuntimeMesh||!api.v17TubeRaw||!api.boxRaw)return {initialized:false};
  const retired=[],made=[];
  function retire(id){const o=api.meshes.find(m=>m.id===id&&!m.hidden);if(o){o.hidden=true;retired.push(id);}}
  function piece(id,block,raw,color='#344039',material=9){
   const o=api.pushRuntimeMesh('HOPE-PHOTO-'+id,'existing',color,1,raw,false,false);
   o.v8Material=material;o.v14Building=block;o.hopePhotoCable=true;made.push(o.id);return o;
  }
  function tube(id,block,points,r=.0055,color='#344039'){return piece(id,block,api.v17TubeRaw(points,r,8),color);}
  function box(id,block,lo,hi,color='#343b35',material=9){return piece(id,block,api.boxRaw(...lo,...hi),color,material);}
  function roofAt(block,x){
   const o=api.meshes.find(m=>m.id==='EX-'+block+'-ROOF-SOFFIT'&&!m.hidden&&m.raw?.length);if(!o)return null;
   let lo=Infinity,hi=-Infinity,a=Infinity,b=Infinity;for(let i=0;i<o.raw.length;i+=6){lo=Math.min(lo,o.raw[i]);hi=Math.max(hi,o.raw[i]);}
   for(let i=0;i<o.raw.length;i+=6){if(Math.abs(o.raw[i]-lo)<.015)a=Math.min(a,o.raw[i+1]);if(Math.abs(o.raw[i]-hi)<.015)b=Math.min(b,o.raw[i+1]);}
   return Number.isFinite(a+b)&&hi-lo>1?a+(b-a)*(x-lo)/(hi-lo):null;
  }
  // The former horizontal P2 sample was generic, not an observed room route.
  retire('V52-B-CLASSROOM-REPRESENTATIVE-HIGH-LINE');
  retire('V52-B-CLASSROOM-REPRESENTATIVE-FITTING');
  const primary=[];
  for(const [room,x,z,photo] of [['B1',21.646,17.64,'oct26_b_p1'],['B2',21.646,25.83,'oct26_b_p2'],['B3',15.204,30.64,'oct26_b_p3']]){
   const ceiling=roofAt('B',x);if(ceiling===null)continue;
   const top=ceiling-.045,bottom=top-.29;
   tube(room+'-HIGH-VERTICAL-LEAD','B',[[x,top,z],[x,bottom,z]],.0045);
   box(room+'-HIGH-TERMINATION','B',[x-.021,bottom-.055,z-.026],[x+.021,bottom+.01,z+.026]);
   primary.push({room,photo,x,z,top,bottom});
  }
  function edge(id,axis,upper=false){
   const mesh=api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
   if(!mesh)return NaN;
   let value=upper?-Infinity:Infinity;
   for(let i=axis;i<mesh.raw.length;i+=6)value=upper?Math.max(value,mesh.raw[i]):Math.min(value,mesh.raw[i]);
   return value;
  }
  const classroomFittings=[];
  // WA0017 shows the cream switch on the pier beside the open woodland
  // doorway and the high exposed conduit starting at the roof steel.
  // WA0015 shows the same fitting types at its photographed doorway.
  const door='EX-B-V21-FRONT-DOOR-1-MINT-REVEALS';
  const window='EX-B-V12-FRONT-WALL-WINDOW-3-BATCH-GLAZING';
  const left=edge(window,2,true)+.035,right=edge(door,2),wallX=edge(door,0,true),sill=edge(door,1);
  if(right-left>.12&&right-left<.55&&Number.isFinite(wallX+sill)){
   const x=wallX+.013,z=left+(right-left)*.45,y=sill+1.08;
   const plate=box('B2-WOODLAND-DOOR-SWITCH','B',[wallX,y-.044,z-.034],[x+.012,y+.044,z+.034],'#c9c8ae',2);
   const rocker=box('B2-WOODLAND-DOOR-SWITCH-ROCKER','B',[x+.012,y-.022,z-.021],[x+.016,y+.022,z+.021],'#aaa996',2);
   const fittings={room:'B2',sources:['wa27_0017','wa27_0015'],nearWindowEdge:left,doorJamb:right,meshes:[plate.id,rocker.id],height:y};
   const room=root.hopePhotoRoofDetails?.rooms.find(r=>r.block==='B'&&r.index===2);
   const bearing=room?.trusses.map(t=>t.bottom.a).filter(p=>p[2]<z).sort((a,b)=>b[2]-a[2])[0];
   if(bearing){
    const endZ=Math.min(z+.055,right-.026),level=bearing[1]-.025;
    const high=tube('B2-WOODLAND-HIGH-CONDUIT','B',[[x,bearing[1],bearing[2]],[x,level,bearing[2]+.026],[x,level,endZ]],.005,'#535746');
    const termination=box('B2-WOODLAND-HIGH-END-FITTING','B',[wallX,level-.024,endZ-.023],[x+.014,level+.024,endZ+.025]);
    fittings.meshes.push(high.id,termination.id);
    fittings.high={startZ:bearing[2],endZ,level};
   }
   classroomFittings.push(fittings);
  }
  // The October Primary 3 doorway photo shows a tan loose lead curved
  // down from the sheets just inside the classroom, clear of the opening.
  const p3Door='EX-B-V11-REAR-DOOR-2-WALL-REVEALS',p3X=edge(p3Door,0)-.99;
  const p3Z=edge(p3Door,2)+.53,ceiling=roofAt('B',p3X);
  if(ceiling!==null&&Number.isFinite(p3X+p3Z+ceiling)){
   const top=ceiling-.014;
   const path=[[p3X,top,p3Z],[p3X-.12,top-.20,p3Z-.045],[p3X-.22,top-.36,p3Z-.068],
    [p3X-.45,top-.54,p3Z-.17],[p3X-.60,top-.70,p3Z-.23],[p3X-.78,top-.835,p3Z-.255],
    [p3X-.77,top-.91,p3Z-.21],[p3X-.71,top-.887,p3Z-.19],[p3X-.68,top-.815,p3Z-.18]];
   const lead=tube('B3-COURTYARD-DOOR-LOOSE-TAN-LEAD','B',path,.007,'#ad8154');
   classroomFittings.push({room:'B3',sources:['oct26_b_p3'],meshes:[lead.id],path});
  }
  // Block A's old wires were left on the unrecessed porch coordinates.
  // Put the photographed switch/drop between the actual door and window.
  for(const id of ['VERTICAL-CABLE','SWITCH','DARK-FITTING','LOOSE-WIRES','HIGH-WIRE','HIGH-FITTING'])retire('V52-A-TEACHER-'+id);
  const ax=56.132709,az=35.31,ay=roofAt('A',ax);
  if(ay!==null){
   tube('A-TEACHER-SWITCH-RISER','A',[[ax,1.35,az],[ax,ay-.065,az]],.0045);
   box('A-TEACHER-SWITCH','A',[ax-.015,1.25,az-.035],[ax+.015,1.37,az+.035],'#c8d0c5',2);
   box('A-TEACHER-LOW-FITTING','A',[ax-.013,.98,az-.04],[ax+.013,1.07,az+.04]);
   tube('A-TEACHER-LOOSE-LEAD','A',[[ax+.005,1.02,az],[ax+.005,.96,az-.07],[ax+.005,.92,az-.14]],.0035);
   const x=57.62,z=33.874,top=roofAt('A',x)-.055,bottom=top-.32;
   tube('A-TEACHER-HIGH-LEAD','A',[[x,top,z],[x,bottom,z]],.0045);
   box('A-TEACHER-HIGH-FITTING','A',[x-.028,bottom-.055,z-.013],[x+.028,bottom+.012,z+.013]);
  }
  // B19 shows a vertical corner conduit, a sagging wire under the roof edge,
  // and a thin lead rising from above the entrance ventilation to a fitting.
  const bx=18.835,bz=11.602,by=roofAt('B',bx);
  if(by!==null){
   const top=by-.09;
   tube('B-TEACHER-CORNER-RISER','B',[[bx,2.075,bz],[bx,top,bz]],.009);
   tube('B-TEACHER-ROOF-EDGE-LEAD','B',[[bx,top,bz],[bx,top-.065,10.82],[bx,top-.095,10.05],[bx,top-.03,9.30]],.0065);
   tube('B-TEACHER-ABOVE-DOOR-LEAD','B',[[bx,2.635,8.98],[bx,2.72,9.20],[bx,2.96,9.36],[bx,3.30,9.43],[bx,top-.03,9.46]],.0035);
   box('B-TEACHER-HIGH-FITTING','B',[bx-.015,top-.14,9.42],[bx+.015,top-.025,9.49]);
  }
  const report={retired,meshes:made,primary,classroomFittings,rooms:{
   A1:'October 2: retain observed pendant drops; no added long wall run.',
   A2:'October 3: retain pendant drops and existing photograph-supported nursery wiring; no generic black wall run added.',
   A3:'Earlier nursery photos: existing pale paired surface leads retained.',
   B1:'October 5: short vertical lead and termination above the window wall, not a long horizontal wall cable.',
   B2:'October 6 short upward lead and WA0017 woodland door switch and high conduit visible at the lower edge of the roof steel.',
   B3:'October 7 short high lead and loose tan drop inside the courtyard doorway.',
   teacherA:'October 18: vertical switch wire between door/window and separate high drop; formerly misplaced porch wires retired.',
   teacherB:'October 19: corner riser, roof-edge sag and lead above the doorway; wall-lamp controls retained.'
  },limits:'Appearance and dimensions are photo estimates, not an electrical installation design. No concealed circuits, destinations or electrical functions are inferred.'};
  root.hopePhotoRoomCableEvidence=report;done=true;api.refresh?.();return {initialized:true,...report};
 }
 root.HopePhotoRoomCables={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
