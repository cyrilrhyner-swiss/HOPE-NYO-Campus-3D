/* Diffuse daylight and furniture contact in the six photographed classrooms.
   The field follows the existing window openings, nursery rooflights and furniture.
   This visual approximation is independent of the sun and lamp controls. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene, rooms=root.hopeClassrooms?.getRoomUses?.(), apertures=root.hopeWindowLightPreview?.windows;
 if(!scene||!rooms||!apertures||root.HopeClassroomDaylight)return;
 const width=128,height=256,wingWidth=64;
 // World-space sampling area for each existing block, including the wall faces.
 const xStart=[14.75,52.35],zStart=8,spanX=7.3,spanZ=29.5;
 const field=new Uint8Array(width*height*4);
 const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
 const activeRooms=rooms.filter(r=>/^(P[123]|nursery_)/.test(r.room));
 const inventory=root.hopeR28Interiors.getInventory();
 const nurserySheets=root.hopeV36ClassroomEnvelope?.getReport().roof?.sheets??[];
 for(const room of activeRooms){
  const [x0,z0,x1,z1]=room.bounds,wing=x0>30?1:0;
  // Only the measured glazing holes are used. Door leaves and their open /
  // closed overlays are a separate user control and do not enter this bake.
  const windows=apertures.filter(q=>!q.door&&!q.closedDoorKey&&q.axis==='x'&&q.room<=5&&q.aperture.plane>=x0-.45&&q.aperture.plane<=x1+.45&&(q.aperture.lo+q.aperture.hi)/2>=z0&&(q.aperture.lo+q.aperture.hi)/2<=z1).map(q=>q.aperture);
  const rooflights=wing?nurserySheets.filter(s=>s.z0>=z0&&s.z1<=z1&&s.x0<x1&&s.x1>x0):[];
  const bodies=inventory.filter(o=>o.room===room.room&&/pupil-desk|pupil-bench|nursery-round-table|teacher-desk|cupboard/.test(o.kind));
  const xlo=Math.max(0,Math.floor((x0-xStart[wing]-.24)/spanX*wingWidth)),xhi=Math.min(wingWidth-1,Math.ceil((x1-xStart[wing]+.24)/spanX*wingWidth));
  const zlo=Math.max(0,Math.floor((z0-zStart-.11)/spanZ*height)),zhi=Math.min(height-1,Math.ceil((z1-zStart+.11)/spanZ*height));
  for(let j=zlo;j<=zhi;j++)for(let i=xlo;i<=xhi;i++){
   const x=xStart[wing]+(i+.5)*spanX/wingWidth,z=zStart+(j+.5)*spanZ/height;
   let low=0,high=0,contact=0;
   for(const q of windows){
    // Three area samples across the sill avoid a single point-light hotspot.
    const dx=Math.abs(x-q.plane),size=(q.hi-q.lo)*(q.top-q.bottom),mid=(q.top+q.bottom)*.5;
    for(let k=0;k<3;k++){
     const dz=z-q.lo-(k+.5)*(q.hi-q.lo)/3,rad2=dx*dx+dz*dz;
     low+=size/3*(dx+.6)/Math.pow(rad2+(mid-.13)**2+1.85,1.5);
     high+=size/3*(dx+.95)/Math.pow(rad2+1.85,1.5);
    }
   }
   // The translucent strips cast a broad wash below and more concentrated
   // light onto upper walls. Reuse the modeled apertures for its position.
   for(const s of rooflights){
    const dx=Math.max(s.x0-x,0,x-s.x1),dz=Math.max(s.z0-z,0,z-s.z1);
    low+=.24*Math.exp(-.5*((dx/1.0)**2+(dz/1.55)**2));
    high+=.60*Math.exp(-.5*((dx/.52)**2+(dz/.75)**2));
   }
   for(const o of bodies){
    const [left,near,right,far]=o.bounds;
    const dx=Math.max(left-x,0,x-right),dz=Math.max(near-z,0,z-far);
    if(dx>.85||dz>.85)continue;
    const d=dx*dx+dz*dz,bench=o.kind==='pupil-bench',strength=bench?.25:.41;
    contact=Math.max(contact,strength*Math.exp(-d/(bench?.045:.095)));
   }
   const corner=1-.145*Math.exp(-Math.max(0,Math.min(x-x0,x1-x,z-z0,z1-z))/.25);
   const idx=(j*width+wing*wingWidth+i)*4;
   // R/G carry low and high daylight exposure. B isolates furniture occlusion
   // so hiding the furniture also clears its contact shadows. A is wall contact.
   field[idx]=Math.round(255*clamp(low/1.15));field[idx+1]=Math.round(255*clamp(high/1.8));
   field[idx+2]=Math.round(255*contact);field[idx+3]=Math.round(255*corner);
  }
  // Outer atlas columns sit beyond the six room bounds. They store the actual
  // window silhouettes for a blurred view-dependent reflection on sealed cement.
  for(const rear of [false,true]){
   const x=rear?x1:x0,edge=(wing*wingWidth+(rear?wingWidth-1:0));
   const row=windows.filter(q=>Math.abs(q.plane-x)<.5);
   for(let j=zlo;j<=zhi;j++){
    const z=zStart+(j+.5)*spanZ/height;let best=null,range=Infinity;
    for(const q of row){const gap=Math.max(q.lo-z,0,z-q.hi);if(gap<range){best=q;range=gap;}}
    if(!best)continue;
    const i=(j*width+edge)*4,spread=.36+.07*(best.hi-best.lo);
    const window=clamp(1-range/spread);
    field[i]=Math.round(255*window*window*(3-2*window));
    field[i+1]=Math.round(255*best.bottom/4);field[i+2]=Math.round(255*best.top/4);field[i+3]=0;
   }
  }
  room.windowCount=windows.length;room.furnitureCount=bodies.length;room.rooflightCount=rooflights.length;
 }
 // A viewer whose eye has stepped into a classroom adapts to its softer
 // daylight. When viewed across the sunlit yard, the same room reads darker.
 function exposure(eye){
  let gap=Infinity;
  for(const room of activeRooms){
   const [x0,z0,x1,z1]=room.bounds;
   gap=Math.min(gap,Math.hypot(Math.max(x0-eye[0],0,eye[0]-x1),Math.max(z0-eye[2],0,eye[2]-z1),Math.max(0,eye[1]-4.4)));
  }
  const blend=clamp((gap-.4)/2.2);return 1-blend*blend*(3-2*blend);
 }
 const textures=new WeakMap();
 function bind(gl){
  gl.activeTexture(gl.TEXTURE0+5);let tex=textures.get(gl);
  if(!tex){
   tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,field);
   for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
   for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
   textures.set(gl,tex);
  }else gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.activeTexture(gl.TEXTURE0);
 }
 for(const o of scene.meshes){
  if(!o.raw?.length||o.hidden)continue;
  const id=o.id;
  let kind=0;
  if(/^EX-[AB]floor$|^V16-INTERIOR-A3-FLOOR$/.test(id))kind=1;
  else if(/^V36-[AB]-ROOM-(?:PAINT|SKIRT)$|^EX-[AB]-CLASSROOM-UPPER-INTERIOR|^V56-[AB]-END-INTERIOR-(?:HIGH|LOW)$|^EX-(?:A-UPPER|B-V65-UPPER)-PARTITION-INFILL$|^V16-INTERIOR-A3-(?:MINT|UPPER-END-PAINT|SKIRT)$/.test(id))kind=2;
  else if(/^R28-EXISTING-(?:P[123]|nursery_(?:baby|middle|top))-/.test(id)||(id==='R28-A3-EXISTING-BOARD'||id==='HOPE-PHOTO-A2-MIDDLE-BLACKBOARD'))kind=3;
  else if(/^EX-[AB]-ROOF-SOFFIT$|^HOPE-PHOTO-EX-[AB]-V37-CLASSROOM-ROOF-STEEL-JOINED/.test(id))kind=4;
  else if(/^EX-[AB]-V(?:18-NURSERY-TRANSLUCENT-SHEET|36-ROOF-DAYLIGHT)-UNDERSIDE/.test(id))kind=5;
  if(kind)o.hopeClassroomDaylight=kind;
 }
 // Perspective-correct pixel coordinates use the same inverse VP as the
 // ordinary material sampler. The four channels are bilinearly interpolated.
 function sampler(f,options,w,h){
  const kind=f[7].hopeClassroomDaylight,inv=options?.inverseVP;
  if(!kind||!inv||!options.classroomEnclosed)return null;
  const wing=f[11]>30?1:0;
  if(!(options.classroomEnclosed&(1<<wing)))return null;
  const day=clamp((options.daylight-.03)/.22);if(!(day>0))return null;
  const near=options.near||.12,far=options.far||360,A=(far+near)/(far-near),B=-2*far*near/(far-near);
  function axis(j,scale,offset){return [2*inv[j]/w*scale,-2*inv[4+j]/h*scale,(-inv[j]+inv[4+j]+A*inv[8+j]+inv[12+j])*scale,B*inv[8+j]*scale+offset];}
  const u=axis(0,wingWidth/spanX,wing*wingWidth-.5-xStart[wing]*wingWidth/spanX),v=axis(2,height/spanZ,-.5-zStart*height/spanZ);
  const worldY=axis(1,1,0);
  const adapt=options.classroomExposure??1,furniture=!!(options.classroomFurniture&(1<<wing)),top=Math.abs(f[9])>.65&&f[12]>.53,eye=options.eye;
  const orient=(f[8]*(eye[0]-f[11])+f[9]*(eye[1]-f[12])+f[10]*(eye[2]-f[13]))>=0?1:-1;
  const vertical=f[9]*orient,tableHeight=kind===3?clamp((f[12]-.22)*1.35):0;
  const mixFloor=kind===1?1:kind===3?.63:kind===2?.20:0;
  return function(x,y,z,rgb,skyShare){
   const tx=(u[0]*x+u[1]*y+u[2])/z+u[3],ty=(v[0]*x+v[1]*y+v[2])/z+v[3];
   const ix=Math.floor(tx),iy=Math.floor(ty);
   if(ix<wing*wingWidth||ix>=wing*wingWidth+wingWidth-1||iy<0||iy>=height-1)return;
   const fx=tx-ix,fy=ty-iy,s=(1-fx)*(1-fy),t=fx*(1-fy),a=(1-fx)*fy,b=fx*fy,i=(iy*width+ix)*4,j=i+width*4;
   const at=c=>(field[i+c]*s+field[i+4+c]*t+field[j+c]*a+field[j+4+c]*b)/255;
   const corner=at(3);if(corner<.72)return;
   const low=at(0),high=at(1),occlusion=furniture?at(2):0;
   const worldHeight=kind===2?(worldY[0]*x+worldY[1]*y+worldY[2])/z+worldY[3]:0;
   let gain=1;
   if(kind===1)gain=(1.03+1.02*low)*corner*(1-occlusion*.83);
   else if(kind===2)gain=1.23+.70*high+.32*clamp((worldHeight-1.45)/2);
   else if(kind===3)gain=(.87+.23*tableHeight+.15*(top&&vertical>0?1:0)+.39*(low*.7+high*.3))*(1-.17*occlusion*(1-tableHeight));
   else if(kind===4)gain=1.04+.54*high;
   else gain=1.66;
   const cool=mixFloor*low*.065,red=.78+adapt*(gain*(1-cool)-.78),green=.78+adapt*(gain-.78),blue=.78+adapt*(gain*(1+cool)-.78);
   rgb[0]*=1+day*(red-1)*(skyShare?skyShare[0]:1);rgb[1]*=1+day*(green-1)*(skyShare?skyShare[1]:1);rgb[2]*=1+day*(blue-1)*(skyShare?skyShare[2]:1);
   if(kind!==1||vertical<.7)return;
   const wx=(tx+.5-wing*wingWidth)/wingWidth*spanX+xStart[wing],wz=(ty+.5)/height*spanZ+zStart;
   const dx=wx-eye[0],dy=eye[1]-.13,dz=wz-eye[2],rear=dx>0;
   if(Math.abs(dx)<.02||dy<=.05)return;
   const plane=wing?(rear?58.75:52.53):(rear?21.67:15.0),hit=(plane-wx)/dx;
   if(hit<=0)return;
   const gz=wz+hit*dz,start=wing?9.2:11.94;
   if(Math.floor((wz-start)/8.18)!==Math.floor((gz-start)/8.18))return;
   const pos=(gz-zStart)/spanZ*height-.5,row=Math.floor(pos);if(row<0||row>=height-1)return;
   const col=wing*wingWidth+(rear?wingWidth-1:0),i0=(row*width+col)*4,i1=i0+width*4,frac=pos-row;
   const blend=c=>(field[i0+c]*(1-frac)+field[i1+c]*frac)/255;
   const mask=blend(0),gh=.13+hit*dy,bottom=blend(1)*4,topEdge=blend(2)*4;
   const rough=clamp((gh-bottom+.42)/.64)*clamp((topEdge+.46-gh)/.72);
   const incidence=clamp(1-dy/Math.hypot(dx,dy,dz));
   const sheen=adapt*mask*rough*(.35+.65*incidence*incidence)*day*(1-.86*occlusion);
   rgb[0]+=20*sheen;rgb[1]+=30*sheen;rgb[2]+=39*sheen;
  };
 }
 root.HopeClassroomDaylight={bind,sampler,exposure,rooms:activeRooms.map(r=>({id:r.room,windows:r.windowCount,rooflights:r.rooflightCount,furniture:r.furnitureCount})),field,width,height};
 scene.refresh?.();
})(typeof window!=='undefined'?window:globalThis);
