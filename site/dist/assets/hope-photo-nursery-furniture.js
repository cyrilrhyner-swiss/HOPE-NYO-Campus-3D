/* October shows the Baby and Middle Class chairs tipped onto their backs for
   storage. The three May Baby Class photos show the same chairs in use. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene,interiors=root.hopeR28Interiors;
 if(!scene||!interiors?.setFurnitureFootprint||root.hopeNurseryFurniture)return;
 const colors=['#b74635','#c6a34b','#395f4c','#78a5a6'];
 const mayPhotos=new Set(['nursery74','nursery76','nursery78']);
 const floor=.13,tableLevel=.64,seat=.295,back=.59,side=.29;
 const inventory=interiors.getInventory();
 const byId=new Map(scene.meshes.filter(m=>!m.hidden&&m.raw?.length).map(m=>[m.id,m]));
 function addBox(raw,...bounds){raw.push(...scene.boxRaw(...bounds));}
 function extent(raw){
  const b=[Infinity,Infinity,-Infinity,-Infinity];
  for(let i=0;i<raw.length;i+=6){
   b[0]=Math.min(b[0],raw[i]);b[1]=Math.min(b[1],raw[i+2]);
   b[2]=Math.max(b[2],raw[i]);b[3]=Math.max(b[3],raw[i+2]);
  }
  return b;
 }
 // The May close view shows an upper hand opening, two back boards, four
 // square legs and lower side ties. October shows the broad painted seat faces.
 const chair=[];
 const h=side/2,leg=.024;
 addBox(chair,-h,seat-.024,-h,h,seat,h);
 for(const x of [-h,h-leg]){
  addBox(chair,x,0,-h,x+leg,seat-.024,-h+leg);
  addBox(chair,x,0,h-leg,x+leg,back,h);
  addBox(chair,x,.066,-h+leg,x+leg,.096,h-leg);
 }
 addBox(chair,-h+leg,seat+.022,h-leg,h-leg,seat+.106,h);
 addBox(chair,-h+leg,seat+.120,h-leg,h-leg,seat+.199,h);
 addBox(chair,-h+leg,back-.038,h-leg,h-leg,back,h);
 function putChair(bucket,position){
  const {x,z,y,vx,vz,tipped}=position;
  const raw=[];
  for(let i=0;i<chair.length;i+=6){
   const [u,height,d,nx,ny,nz]=chair.slice(i,i+6);
   if(tipped){
    // Upper face of the seat faces out into the room. Its slotted back lies
    // flat on the supporting table (or on the chair directly beneath it).
    const outward=height-seat;
    raw.push(x+vz*u+vx*outward,y+h-d,z-vx*u+vz*outward,
     vz*nx+vx*ny,-nz,-vx*nx+vz*ny);
   }else{
    // The back is opposite the sitting direction, towards the open room.
    raw.push(x+vz*u+vx*d,y+height,z-vx*u+vz*d,
     vz*nx+vx*nz,ny,-vx*nx+vz*nz);
   }
  }
  bucket.push(...raw);return extent(raw);
 }
 function roundTable(top,frame,x,z,r){
  const n=20,y=.73,thick=.032;
  for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;
   const p=[x+r*Math.cos(a),y,z+r*Math.sin(a)],q=[x+r*Math.cos(b),y,z+r*Math.sin(b)];
   // Positive-Y winding on the cap, with a closed underside as seen when low.
   top.push(x,y,z,0,1,0,...q,0,1,0,...p,0,1,0);
   const lowP=[p[0],y-thick,p[2]],lowQ=[q[0],y-thick,q[2]];
   top.push(x,y-thick,z,0,-1,0,...lowP,0,-1,0,...lowQ,0,-1,0);
   scene.addQuad(top,lowP,lowQ,q,p,[Math.cos((a+b)/2),0,Math.sin((a+b)/2)]);
  }
  const reach=r*.47,post=.020;
  for(const dx of [-reach,reach])for(const dz of [-reach,reach])
   addBox(frame,x+dx-post,floor,z+dz-post,x+dx+post,y-thick,z+dz+post);
  return [x-r,z-r,x+r,z+r];
 }
 function storageSurfaces(room,result,first,last){
  const baby=room==='nursery_baby',groups=4,step=(last-first)/groups;
  // Several colored frames visually support each row. Only the exposed
  // edges and framing are known; the small joints between tops are estimated.
  for(let i=0;i<groups;i++){
   const a=first+step*i+.001,b=a+step-.002;
   const bounds=baby?[57.947,a,58.647,b]:[a,17.435,b,18.135];
   const [x0,z0,x1,z1]=bounds,frames=result.paint[(i+2)%4],w=.037;
   addBox(result.tables,x0,tableLevel-.031,z0,x1,tableLevel,z1);
   for(const x of [x0+.04,x1-.04-w])for(const z of [z0+.04,z1-.04-w])
    addBox(frames,x,floor,z,x+w,tableLevel-.031,z+w);
   for(const x of [x0+.04,x1-.04-w])addBox(frames,x,floor+.12,z0+.04,x+w,floor+.152,z1-.04);
   for(const z of [z0+.04,z1-.04-w])addBox(frames,x0+.04,tableLevel-.095,z,x1-.04,tableLevel-.031,z+w);
   result.supports.push(bounds);
  }
 }
 function layout(room,stored,chairs,tables){
  const baby=room==='nursery_baby';
  const r={tables:[],paint:colors.map(()=>[]),footprints:new Map(),supports:[],chairBases:[]};
  // Table centers read back from nursery76 at the existing top height
  // fall in three columns and two rows. Keep the two outer columns far
  // enough inside the real walls for the photographed chairs around them.
  const mayTables=[[53.72,11.66],[53.72,13.55],[55.68,11.51],[55.68,13.53],[57.72,11.31],[57.72,13.46]];
  if(stored)storageSurfaces(room,r,baby?10.65:52.92,baby?14.45:58.11);
  const tableHandles=[...tables.map(t=>t.handle),'PHOTO-'+room+'-TABLE-5','PHOTO-'+room+'-TABLE-6'];
  tableHandles.forEach((handle,i)=>{
   if(stored&&i>=2){r.footprints.set(handle,{bounds:r.supports[i-2],round:false});return;}
   const b=tables[i]?.bounds,c=stored?[(b[0]+b[2])/2,(b[1]+b[3])/2]:mayTables[i];
   const radius=stored?(b[2]-b[0])/2:.55;
   r.footprints.set(handle,{bounds:roundTable(r.tables,r.paint[(i+1)%4],...c,radius),round:true});
  });
  const frontCount=baby?12:16;
  chairs.forEach((item,i)=>{
   let p;
   if(stored){
    const upper=i>=frontCount,slot=upper?(baby?i-frontCount:(i-frontCount)*2+1):i;
    const t=(slot+.5)/frontCount;
    const x=baby?58.30+(upper?.018:0):52.92+t*5.19;
    const z=baby?10.65+t*3.80:17.78-(upper?.018:0);
    p={x,z,y:tableLevel+(upper?side:0),vx:baby?-1:0,vz:baby?0:1,tipped:true};
   }else{
    const [x,z]=mayTables[Math.floor(i/4)],angle=i%4*Math.PI/2;
    const vx=Math.cos(angle),vz=Math.sin(angle);
    // Tuck the seat fronts just under the tabletop edge to keep the
    // photographed chair groups and a continuous aisle between them.
    p={x:x+vx*.64,z:z+vz*.64,y:floor,vx,vz,tipped:false};
   }
   const colorNumber=parseInt(item.handle,16)%colors.length;
   r.footprints.set(item.handle,{bounds:putChair(r.paint[colorNumber],p),round:false});r.chairBases.push(p);
  });
  return r;
 }
 const rooms=[];
 for(const room of ['nursery_baby','nursery_middle']){
  const prefix='R28-EXISTING-'+room+'-',targets=[byId.get(prefix+'nursery-round-table'),...colors.map(c=>byId.get(prefix+c))];
  const chairs=inventory.filter(e=>e.room===room&&e.kind==='child-chair');
  const tables=inventory.filter(e=>e.room===room&&e.kind==='nursery-round-table');
  if(targets.some(m=>!m)||tables.length!==4||chairs.length!==24)continue;
  const stored=layout(room,true,chairs,tables);
  const active=room==='nursery_baby'?layout(room,false,chairs,tables):null;
  rooms.push({room,targets,stored,active,current:null});
 }
 if(!rooms.length)return;
 // Both October interiors show a high mint unit beside the window. The
 // May and October Baby Class views also show a shorter timber panel
 // beside it, with a small sheet on the timber and larger taped sheets
 // on the green face. Keep the body against the solid end pier.
 const cases=[];
 for(const entry of rooms){
  const baby=entry.room==='nursery_baby',z1=baby?17.12:25.31,z0=z1-.77;
  const x1=58.69,x0=x1-.502,y0=floor,y1=baby?2.10:2.06;
  const meshes=[];
  function emitCase(id,color,mat,raw){
   const mesh=scene.pushRuntimeMesh('HOPE-PHOTO-'+(baby?'A1':'A2')+'-WINDOW-CUPBOARD-'+id,'details',color,1,raw,false,false);
   mesh.v8Material=mat;mesh.v28Room=entry.room;mesh.v28Furniture=true;mesh.v14Building='A';
   meshes.push(mesh.id);
  }
  emitCase('BODY','#8aa77f',2,scene.boxRaw(x0,y0+.086,z0,x1,y1,z1));
  emitCase('TOE','#353b32',2,scene.boxRaw(x0,y0,z0,x1,y0+.086,z1));
  let board=null;
  if(baby){
   const wood=[],panelLo=z0-.25,panelHi=z0+.09,panelTop=1.96;
   const panelX=y=>x0+.315+.055*(y-y0);
   const px=(y,z,depth=0)=>[panelX(y)+depth,y,z];
   const face=[px(y0,panelLo),px(y0,panelHi),px(panelTop,panelHi),px(panelTop,panelLo)];
   const rear=face.map(([x,y,z])=>[x+.022,y,z]);
   const norm=Math.hypot(1,.055),front=[-1/norm,.055/norm,0];
   scene.addQuad(wood,...face,front);
   scene.addQuad(wood,...rear.slice().reverse(),front.map(v=>-v));
   const edges=[[0,1,[0,-1,0]],[1,2,[0,0,1]],[2,3,[0,1,0]],[3,0,[0,0,-1]]];
   for(const [a,b,n] of edges)scene.addQuad(wood,face[b],face[a],rear[a],rear[b],n);
   emitCase('TIMBER-PANEL','#9e7655',6,wood);
   const note=[];
   scene.addQuad(note,px(1.48,panelLo+.032,-.003),px(1.486,panelLo+.208,-.003),
    px(1.735,panelLo+.213,-.003),px(1.728,panelLo+.028,-.003),front);
   emitCase('TIMBER-NOTE','#ddd6c5',0,note);
   // Raised folds keep the large taped sheet legible as paper in Fast.
   const paper=[],folds=[
    [[z0+.12,1.34],[z0+.35,1.35],[z0+.54,1.325]],
    [[z0+.115,1.55],[z0+.35,1.57],[z0+.55,1.54]],
    [[z0+.105,1.78],[z0+.34,1.77],[z0+.55,1.76]]
   ];
   const p=(row,col)=>[x0-.004-((row+col)%2)*.009,folds[row][col][1],folds[row][col][0]];
   for(let row=0;row<2;row++)for(let col=0;col<2;col++)
    scene.addQuad(paper,p(row,col),p(row,col+1),p(row+1,col+1),p(row+1,col),[-1,0,0]);
   emitCase('FOLDED-PAPER','#d0c9b5',0,paper);
   const tape=[];
   for(const z of [z0+.13,z0+.52])addBox(tape,x0-.018,1.745,z-.022,x0-.013,1.811,z+.022);
   emitCase('PAPER-TAPE','#c6b28e',0,tape);
   board={z:[panelLo,panelHi],top:panelTop,thickness:.022};
  }
  const bounds=[x0,board?.z[0]??z0,x1,z1];
  interiors.setFurnitureFootprint('PHOTO-'+(baby?'A1':'A2')+'-WINDOW-CUPBOARD',entry.room,bounds);
  const sources=baby?['nursery76','nursery78','oct26_a_baby']:['oct26_a_middle'];
  cases.push({room:entry.room,bounds,height:y1-y0,board,meshes,sources});
 }
 // These are the same teaching desks in three independent views. Keep the
 // registered worktops and their walking bounds while rebuilding the frame.
 const teacherDesks=[],deskCovers=[];
 for(const entry of rooms){
  const i=entry.room==='nursery_baby'?0:1,prefix='V36-NURSERY-TEACHER-DESK-'+i+'-';
  const top=byId.get(prefix+'TOP'),legs=byId.get(prefix+'LEGS'),panel=byId.get(prefix+'FRONT');
  if(!top||!legs||!panel)continue;
  const [x0,z0,x1,z1]=extent(top.raw),wood=[],frame=[],inset=[];
  addBox(wood,x0,.849,z0,x1,.880,z1);
  addBox(wood,x0+.005,.652,z0+.008,x0+.035,.850,z1-.008);
  addBox(wood,x1-.036,.912,z0+.014,x1-.012,.976,z1-.014);
  addBox(inset,x0+.048,.243,z0+.056,x0+.063,.654,z1-.056);
  for(const [sign,z] of [[1,z0],[-1,z1]]){
   const upperZ=z+sign*.070,lowerZ=z+sign*.032;
   const path=[[x0+.054,.849,upperZ],[x0+.027,.148,lowerZ],
    [x1-.030,.148,lowerZ],[x1-.042,.849,upperZ],[x1-.030,.947,upperZ]];
   frame.push(...scene.v17TubeRaw(path,.013,6));
   addBox(frame,x0+.049,.232,Math.min(lowerZ,upperZ),x0+.068,.249,Math.max(lowerZ,upperZ));
  }
  scene.replaceMesh(top,wood);scene.replaceMesh(legs,frame);scene.replaceMesh(panel,inset);
  legs.v8Material=9;legs.col=[.41,.405,.369];panel.col=[.79,.784,.737];
  // In October a loose cloth hangs over the Baby Class front, while the
  // Middle Class and the May desk show sheets of paper on top.
  const paper=[];addBox(paper,x0+.075,.881,z0+.10,x1-.09,.889,z1-.11);
  addBox(paper,x0+.13,.889,z1-.32,x1-.11,.903,z1-.13);
  const makeCover=(suffix,color,raw)=>{
   const o=scene.pushRuntimeMesh(prefix+suffix,'details',color,1,raw,false,false);
   o.v8Material=0;o.v28Furniture=true;o.v28Room=entry.room;o.v14Building='A';return o;
  };
  const sheets=makeCover('PAPERS','#e3ddd1',paper);
  if(entry.room==='nursery_baby'){
   const cloth=[],heights=[.86,.78,.73,.81,.84,.71,.74,.82,.86];
   const rows=heights.map((hem,j)=>{
    const z=z0+.076+j*.119,wave=Math.cos(j*2.5)*.012;
    return [[x1-.116,.887,z],[x0+.19,.896+wave*.35,z+wave],
     [x0+.004,.893+wave*.45,z],[x0-.014+wave,hem,z+wave*.7]];
   });
   for(let j=1;j<rows.length;j++)for(let i=1;i<rows[j].length;i++){
    const p=rows[j-1][i-1],q=rows[j][i-1],r=rows[j][i],t=rows[j-1][i];
    const a=r.map((v,k)=>v-p[k]),b=q.map((v,k)=>v-p[k]);
    const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const length=Math.hypot(...n);
    scene.addQuad(cloth,p,t,r,q,n.map(v=>v/length));
   }
   deskCovers.push({sheets,cloth:makeCover('DRAPED-CLOTH','#d4cfc0',cloth)});
  }
  teacherDesks.push({room:entry.room,bounds:[x0,z0,x1,z1],top:.88,rail:.976,frame:'metal sled'});
 }

 // October floor outlines come from the exposed corners and long front
 // edges. Points under the children and at the edge of frame are estimates.
 const padDefinitions=[
  {room:'nursery_baby',id:'A1-WOVEN',tile:'nurseryPadWeave',color:'#aa988a',repeat:[.18,.14],height:.045,
   outline:[[53.96,10.74],[54.59,9.41],[56.65,9.48],[56.72,11.29],[55.12,11.52],[54.02,11.81]]},
  {room:'nursery_middle',id:'A2-WOVEN',tile:'nurseryPadWeave',color:'#aa988a',repeat:[.18,.14],height:.052,
   outline:[[53.04,19.42],[56.74,19.24],[56.47,20.88],[54.48,20.94],[53.03,20.65]]},
  {room:'nursery_middle',id:'A2-PLAIN',tile:'nurseryPadPlain',color:'#b58a58',repeat:[.23,.19],height:.038,
   outline:[[53.03,20.68],[54.43,20.95],[54.34,21.68],[54.22,21.77],[53.04,21.57]]}
 ];
 function floorPad(d){
  const raw=[],low=floor+.001,high=low+d.height;
  // Short chamfered corners and a narrower top ring catch the light along
  // the edge without using a subdivision surface or a transparent overlay.
  const outline=d.outline.flatMap((p,i,points)=>{
   const along=q=>{const dx=q[0]-p[0],dz=q[1]-p[1],f=.037/Math.hypot(dx,dz);return [p[0]+f*dx,p[1]+f*dz];};
   return [along(points[(i+points.length-1)%points.length]),along(points[(i+1)%points.length])];
  }).reverse();
  const n=outline.length,c=outline.reduce((a,p)=>[a[0]+p[0]/n,a[1]+p[1]/n],[0,0]);
  const inner=outline.map(([x,z])=>[x+(c[0]-x)*.012,high,z+(c[1]-z)*.020]);
  for(let i=0;i<n;i++){
   const j=(i+1)%n,[x,z]=outline[i],[u,v]=outline[j],mag=Math.hypot(u-x,v-z);
   const nx=(z-v)/mag,nz=(u-x)/mag,shoulder=high-.013;
   const a=[x,shoulder,z],b=[u,shoulder,v];
   raw.push(c[0],high,c[1],0,1,0,...inner[i],0,1,0,...inner[j],0,1,0);
   scene.addQuad(raw,[x,low,z],[u,low,v],b,a,[nx,0,nz]);
   scene.addQuad(raw,a,b,inner[j],inner[i],[nx*.71,.71,nz*.71]);
  }
  const mesh=scene.pushRuntimeMesh('HOPE-PHOTO-'+d.id+'-FLOOR-PAD','details',d.color,1,raw,false,false);
  mesh.v8Material=0;mesh.v28Room=d.room;mesh.v28Furniture=true;mesh.v14Building='A';
  mesh.hopeNurseryFloorPad={tile:d.tile,repeat:d.repeat};return mesh;
 }
 const floorPads=padDefinitions.map(floorPad);
 function sync(){
  const view=root.hopeCameraFitBridge?.state(),may=view?.open&&mayPhotos.has(view.photoKey);
  let changed=false;
  for(const entry of rooms){
   const selected=may&&entry.active?entry.active:entry.stored;
   if(selected===entry.current)continue;
   const groups=[selected.tables,...selected.paint];
   entry.targets.forEach((mesh,i)=>scene.replaceMesh(mesh,groups[i]));
   for(const [handle,{bounds,round}] of selected.footprints)interiors.setFurnitureFootprint(handle,entry.room,bounds,true,'nursery-activity-table',round);
   entry.current=selected;changed=true;
  }
  for(const {sheets,cloth} of deskCovers){
   if(Boolean(cloth.hidden)!==Boolean(may)||Boolean(sheets.hidden)===Boolean(may)){
    cloth.hidden=Boolean(may);sheets.hidden=!may;changed=true;
   }
  }
  for(const m of floorPads){
   const hidden=Boolean(may&&m.v28Room==='nursery_baby');
   if(Boolean(m.hidden)!==hidden){m.hidden=hidden;changed=true;}
  }
  if(changed)scene.refresh?.();
 }
 root.hopeNurseryFurniture={
  rooms:rooms.map(e=>({room:e.room,chairs:e.stored.chairBases.length,tables:e.stored.footprints.size-e.stored.chairBases.length,storedSupports:e.stored.supports})),
  cases,teacherDesks,floorPads:padDefinitions.map(({room,id,height,outline})=>({room,id,height,outline})),activeLayout:()=>rooms[0].current===rooms[0].active?'May classroom use':'October chair storage',
  sources:['oct26_a_baby','oct26_a_middle','nursery74','nursery76','nursery78'],
  limits:'The photos distinguish storage from classroom use. Chair and table spacing, cupboard and panel dimensions, desk frames and rail, and the obscured edges and thickness of the floor pads are estimated.'
 };
 root.hopeCameraFitBridge?.subscribe(sync);sync();
})(typeof window!=='undefined'?window:globalThis);
