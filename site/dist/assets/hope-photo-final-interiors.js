/* Final interior details from the registered school photo groups.
   Model dimensions are estimates tied to the existing room and furniture. */
(function (root) {
 'use strict';
 const api=root.hopePhotoCorrectionScene;
 if(!api || root.hopePhotoFinalInteriors) return;
 const find=id=>api.meshes.find(mesh=>mesh.id===id&&!mesh.hidden&&mesh.raw?.length);
 const bounds=raw=>{
  const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<raw.length;i+=6)for(let j=0;j<3;j++){
   b[j]=Math.min(b[j],raw[i+j]);
   b[j+3]=Math.max(b[j+3],raw[i+j]);
  }
  return b;
 };
 const box=api.boxRaw, made=[];
 const emit=(name,color,mat,raw,block,room)=>{
  const mesh=api.pushRuntimeMesh('HOPE-PHOTO-FINAL-'+name,'details',color,1,raw,false,false);
  mesh.v8Material=mat;
  mesh.v14Building=block;
  if(room){mesh.v28Furniture=true;mesh.v28Room=room;}
  mesh.hopePhotoFinalInterior=true;
  made.push(mesh.id);
  return mesh;
 };
 const report={made,teacherB:null,nursery:[],floor:null,primaryPanel:null};

 // October's Block B room views show darker neutral cement while the porch
 // has lighter concrete. The slab is already separate from the veranda.
 const floor=find('EX-Bfloor');
 if(floor){
  const previous=Array.from(floor.col);
  floor.col=[.385,.4,.387];
  report.floor={mesh:floor.id,previous,color:Array.from(floor.col),sources:['wa27_0006','wa27_0007','wa27_0009','wa27_0015','wa27_0016','wa27_0017']};
 }

 // The October P2 view and WA0016 show a separate steel panel in front of
 // the wide window. The lower sheet crosses the sill and reaches the floor.
 const p2Window=find('EX-B-V12-REAR-WALL-WINDOW-3-BATCH-MINT');
 if(floor&&p2Window){
  const [wallX,,,,,windowEnd]=bounds(p2Window.raw), floorY=bounds(floor.raw)[4];
  const width=.97,height=2.16,rail=.946,halfDepth=.018;
  const lean=.192,turn=-.046;
  const sinLean=Math.sin(lean), cosLean=Math.cos(lean), sinTurn=Math.sin(turn), cosTurn=Math.cos(turn);
  const along=[sinTurn,0,-cosTurn];
  const up=[cosTurn*sinLean,cosLean,sinTurn*sinLean];
  const normal=[cosTurn*cosLean,-sinLean,sinTurn*cosLean];
  const base=[wallX-.030-height*up[0],floorY+halfDepth*sinLean,windowEnd-.628];
  function profile(x0,y0,x1,y1,depth){
   const raw=box(x0,y0,-depth,x1,y1,depth);
   for(let i=0;i<raw.length;i+=6){
    const [x,y,z,nx,ny,nz]=raw.slice(i,i+6);
    for(let j=0;j<3;j++){
     raw[i+j]=base[j]+x*along[j]+y*up[j]+z*normal[j];
     raw[i+j+3]=nx*along[j]+ny*up[j]+nz*normal[j];
    }
   }
   return raw;
  }
  const stile=.039, top=.043;
  const frame=profile(0,0,stile,height,halfDepth)
   .concat(profile(width-stile,0,width,height,halfDepth),
    profile(stile,0,width-stile,.034,halfDepth),
    profile(stile,rail-.019,width-stile,rail+.019,halfDepth),
    profile(stile,height-top,width-stile,height,halfDepth));
  for(let i=1;i<=6;i++){
   const x=stile+(width-2*stile)*i/7;
   frame.push(...profile(x-.008,rail+.019,x+.008,height-top,.008));
  }
  const steel=emit('P2-LEANING-PANEL-FRAME','#273945',9,frame,'B','P2');
  const inset=profile(stile,.034,width-stile,rail-.019,.011);
  const skin=emit('P2-LEANING-PANEL-SHEET','#2f4452',9,inset,'B','P2');
  report.primaryPanel={room:'P2',window:p2Window.id,meshes:[steel.id,skin.id],
   sources:['oct26_b_p2','wa27_0016'],status:'Loose panel shown by the window. Position and dimensions are visual estimates.'};
 }

 const electronics=find('HOPE-PHOTO-B-TEACHER-ELECTRONICS');
 const table=find('HOPE-PHOTO-B-TEACHER-REAR-TV-TABLE');
 const desktop=find('HOPE-PHOTO-B-TEACHER-DESK-TOP');
 const chairs=find('HOPE-PHOTO-B-TEACHER-CHAIRS');
 if(electronics?.raw.length===648 && table && desktop && chairs){
  const tv=bounds(electronics.raw.slice(0,216));
  const laptop=bounds(electronics.raw.slice(216,432));
  const printer=Array.from(electronics.raw.slice(432));
  const support=bounds(table.raw);
  const desk=bounds(desktop.raw);
  const zMid=(tv[2]+tv[5])/2, y=support[4], left=zMid-.35, right=zMid+.35;
  const screenX=(support[0]+support[3])/2-.04;
  const tvRaw=box(screenX,y+.064,left,screenX+.043,y+.48,right);
  for(const z of [left+.115,right-.115]){
   tvRaw.push(...box(screenX-.070,y,z-.025,screenX+.104,y+.018,z+.025));
   tvRaw.push(...box(screenX+.014,y+.018,z-.014,screenX+.043,y+.078,z+.014));
  }
  emit('TEACHER-B-TV-PANEL','#25292b',9,tvRaw,'B','teacher_B');
  emit('TEACHER-B-TV-SCREEN','#101819',9,
   box(screenX-.003,y+.084,left+.018,screenX,y+.458,right-.018),'B','teacher_B');
  const [x0,,z0,x1,,z1]=laptop, level=desk[4];
  const keyboard=box(x0,level,z0,x1,level+.023,z1);
  const hinge=level+.024, head=level+.196, slope=.048, rim=.012;
  api.addQuad(keyboard,[x0,hinge,z0],[x1,hinge,z0],[x1,head,z0-slope],[x0,head,z0-slope],[0,.27,.96]);
  api.addQuad(keyboard,[x1,hinge,z0-.003],[x0,hinge,z0-.003],[x0,head,z0-slope-.003],[x1,head,z0-slope-.003],[0,-.27,-.96]);
  emit('TEACHER-B-LAPTOP','#414745',9,keyboard,'B','teacher_B');
  const display=[];
  api.addQuad(display,[x0+rim,hinge+rim,z0+.001],[x1-rim,hinge+rim,z0+.001],
   [x1-rim,head-rim,z0-slope+.006],[x0+rim,head-rim,z0-slope+.006],[0,.27,.96]);
  emit('TEACHER-B-LAPTOP-SCREEN','#232e2f',9,display,'B','teacher_B');
  emit('TEACHER-B-PRINTER','#394247',9,printer,'B','teacher_B');
  electronics.hidden=true;

  // Low stretchers attach to the existing white teaching-table legs.
  const frame=[], inset=.026, leg=.047, low=.265, high=.307;
  for(const x of [desk[0]+inset,desk[3]-leg]){
   frame.push(...box(x,low,desk[2]+inset,x+leg-inset,high,desk[5]-inset));
  }
  frame.push(...box(desk[0]+inset,low,desk[2]+inset,desk[3]-inset,high,desk[2]+leg));
  emit('TEACHER-B-DESK-LOW-FRAME','#c8cec3',9,frame,'B','teacher_B');
  chairs.col=[.49,.292,.224];
  report.teacherB={sources:['wa27_0007','wa27_0009'],tvWidth:.70,
   televisionSeat:y,laptopSeat:level,formerElectronics:electronics.id,printerVerticesRetained:true};
 }

 // Three small markers over A1 and A2 recur in the source views. Register
 // paper sizes to each board's actual width and leave contents unreadable.
 const nurseryBoards=[
  {id:'R28-EXISTING-nursery_baby-blackboard',name:'A1',sheets:true,sources:['oct26_a_baby','nursery74','nursery76','nursery78']},
  {id:'HOPE-PHOTO-A2-MIDDLE-BLACKBOARD',name:'A2',sheets:false,sources:['oct26_a_middle']}
 ];
 for(const spec of nurseryBoards){
  const board=find(spec.id);
  if(!board)continue;
  const [x0,y0,,x1,y1,z]=bounds(board.raw), width=x1-x0, center=(x0+x1)/2;
  if(width<3||width>5)continue;
  const folded=[],yellow=[];
  for(const dx of [-.40,.37]){
   const x=center+dx, base=y1+.017, top=base+.33;
   api.addQuad(folded,[x-.104,base,z+.004],[x+.104,base,z+.004],
    [x+.091,top,z+.017],[x-.087,top-.052,z+.009],[0,0,1]);
  }
  yellow.push(...box(center-.095,y1+.045,z+.006,center+.095,y1+.177,z+.014));
  emit('NURSERY-'+spec.name+'-FOLDED-MARKERS','#ceb786',2,folded,'A');
  emit('NURSERY-'+spec.name+'-CENTRAL-CARD','#dfa773',2,yellow,'A');
  if(spec.sheets){
   const paper=[],tape=[];
   for(const [x,dx,h] of [[x0-.60,.53,.79],[x1+.065,.55,.76]]){
    const y=y0+.17;
    paper.push(...box(x,y,z+.004,x+dx,y+h,z+.009));
    for(const k of [0,1]){
     tape.push(...box(x-.022,y+k*(h-.034),z+.009,x+.06,y+k*(h-.034)+.035,z+.015));
     tape.push(...box(x+dx-.055,y+k*(h-.034),z+.009,x+dx+.022,y+k*(h-.034)+.035,z+.015));
    }
   }
   emit('NURSERY-A1-TEACHING-SHEETS','#d1dcd2',2,paper,'A');
   emit('NURSERY-A1-SHEET-TAPE','#32648a',2,tape,'A');
  }
  report.nursery.push({room:spec.name,board:spec.id,sources:spec.sources});
 }
 root.hopePhotoFinalInteriors=report;
 api.refresh?.();
})(typeof window!=='undefined'?window:globalThis);
