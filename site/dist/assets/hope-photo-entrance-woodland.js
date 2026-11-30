/* May 15 photos 0039/0043 from the road and 0071/0075 from campus show
   a short, dense woodland fringe behind the wire. Register its taper and
   tallest crown against the existing blue posts and timber entrance pole.
   The partly hidden stem positions and plant heights are visual estimates. */
(function (root) {
 'use strict';
 const scene = root.hopePhotoCorrectionScene;
 const boundary = root.hopeBoundaryGeometry?.get();
 const gate = boundary?.entrance;
 if (!scene || !gate || root.hopePhotoEntranceWoodland) return;
 const along = gate.b.map((v,i) => (v - gate.a[i]) / gate.clearWidth);
 const ground = -.247;
 const inward = [-along[1],along[0]];
 // Keep the woodland just inside the bends of the western frontage.
 const runs=boundary.fenceRuns.slice(0,boundary.fenceRuns.findIndex(run=>run.handle==='BOUNDARY-0a')+1);
 function fenceZ(x){
  const {start,end}=runs.find(run=>run.end[0]>=x)??runs.at(-1);
  return start[1]+(end[1]-start[1])*(x-start[0])/(end[0]-start[0]);
 }
 const inside=p=>p[2]-fenceZ(p[0]);
 const slope=Math.max(...runs.map(({start,end})=>Math.abs((end[1]-start[1])/(end[0]-start[0]))));
 const clearance=p=>Math.max(.015,(inside(p)-.035)/(1+slope));
 function seat(p){
  return [p[0],p[1],Math.max(p[2],fenceZ(p[0])+.055)];
 }
 function point(station,depth,y){
  const x=gate.center[0]+along[0]*station-along[1]*depth;
  return [x,y,fenceZ(x)+depth/along[0]];
 }
 function random(i,k) {
  const x = Math.sin(i*39.57+k*94.13)*29423.415;
  return x - Math.floor(x);
 }
 const wood=[], colors=['#41563a','#536640','#586e50','#65794a','#768456'], leaves=colors.map(()=>[]);
 const sprays=[];
 function triangle(raw,a,b,c) {
  const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...n);
  if(length<.00001)return;
  const normal=n.map(f=>f/length);
  raw.push(...a,...normal,...b,...normal,...c,...normal);
 }
 function mix(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
 // Each fast cluster has a raised shoulder and an uneven taper at both
 // ends. Oversized solid crown volumes would close up the gaps between the
 // taller plants. Richer rendering continues each cluster into real leaf tips.
 function cluster(center,yaw,r,seed,kind){
  center=seat(center);
  r=Math.min(r,clearance(center));
  const [x,y,z]=center,top=[],bottom=[],sides=4;
  const h=r*(kind==='droop'?1.61:1.26);
  const tip=[x+Math.cos(yaw)*r*.25,y+h*.74,z+Math.sin(yaw)*r*.25];
  const foot=[x-r*.12,y-h*.71,z+r*.09];
  for(let i=0;i<sides;i++){
   const a=yaw+i*Math.PI*2/sides,rad=r*(.79+random(seed,i)*.21);
   const dx=Math.cos(a)*rad,dz=Math.sin(a)*rad;
   top.push([x+dx*.68,y+h*(.25+.16*random(seed,7+i)),z+dz*.68]);
   bottom.push([x+dx,y-h*(.04+.26*random(seed,16+i)),z+dz]);
  }
  for(let i=0;i<sides;i++){
   const k=(i+1)%sides;
   const dark=leaves[kind==='droop'?2:(i+seed)%3],light=leaves[kind==='droop'?2+(seed+i)%2:2+(seed+i)%3];
   triangle(light,tip,top[k],top[i]);triangle(light,top[i],top[k],bottom[i]);
   triangle(dark,bottom[i],top[k],bottom[k]);triangle(dark,foot,bottom[i],bottom[k]);
  }
 }
 function tuft(center,yaw,radius,seed,kind){
  const slot=kind==='droop'?(seed%5===0?1:5):kind==='spire'?(seed%3?1:0):[4,5,6,7][seed%4];
  const w=.34+radius*1.86,h=.44+radius*(kind==='droop'?2.19:1.75),slope=-.39+random(seed,90)*.68;
  center=seat(center);
  const reach=.5*(w+Math.abs(Math.sin(slope))*h);
  const scale=Math.min(1,clearance(center)/Math.max(.001,reach));
  sprays.push([center,yaw,w*scale,h*scale,slope,slot,random(seed,91)>.5]);
 }
 // Station is metres along the fence, measured from the entrance centre.
 // The narrow upper leader appears immediately on the woodland side of the
 // pole. The next pointed crown and the lower blue-grey sprays fall back
 // toward the irregular, lower left side of the same run.
 const strata=[
  [-3.86,.99,7.35,1.00,'spire'],[-5.40,1.32,3.22,1.02,'droop'],
  [-6.43,1.56,5.66,.87,'spire'],[-7.80,.98,3.84,1.12,'droop'],
  [-9.07,1.74,4.77,1.30,'bush'],[-10.56,1.35,3.37,1.13,'bush'],
  [-12.48,1.86,4.36,1.37,'droop'],[-14.56,1.62,4.53,1.29,'bush'],
  [-16.25,2.04,4.12,1.28,'bush'],[-18.34,1.40,3.20,1.29,'bush'],
  [-20.46,1.83,4.43,1.40,'droop'],[-22.52,1.62,3.32,1.26,'bush'],
  [-24.26,1.84,3.74,1.12,'droop']
 ];
 function stem(from,to,r){wood.push(...scene.v17TubeRaw([seat(from),seat(to)],r,4));}
 for(const [j,[s,depth,h,width,kind]] of strata.entries()){
  const bend=(random(j,27)-.45)*.48;
  const axis=t=>point(s+bend*t,depth+.22*Math.sin(t*Math.PI*.8+j)*t,ground+h*t);
  const levels=[0,.34,.65,.90,1];
  for(let i=1;i<levels.length;i++)stem(axis(levels[i-1]),axis(levels[i]),(.070+.0016*h)*(1-.84*levels[i-1]));
  const count=kind==='spire'?34:25;
  for(let i=0;i<count;i++){
   const seed=j*101+i+1,level=(i+.5)/count;
   const t=.13+.865*level,angle=j*1.13+i*2.4+(random(seed,2)-.5)*.59;
   const u=width*Math.pow(Math.sin(Math.PI*((t-.08)/.96)),.65)*(.70+.29*random(seed,3));
   const start=axis(t),end=[start[0]+Math.cos(angle)*u,start[1]+u*(.20+.38*random(seed,4)),start[2]+Math.sin(angle)*u];
   const elbow=mix(start,end,.53);elbow[1]-=u*.15;
   const retreat=Math.max(0,.17-inside(end));
   end[0]+=inward[0]*retreat;end[2]+=inward[1]*retreat;
   if(i%5===0)stem(start,end,.025);
   if(i%4===0){
    const core=mix(start,end,.61);
    cluster(core,angle,.18+u*.81,seed,kind);
   }
   tuft(end,angle,u*.52+.14,seed,kind);
   if(i%2===0)tuft(mix(elbow,end,.28),angle+.74,u*.42+.10,seed+895,kind);
  }
 }
 // Short growth seen behind the wire. Cluster heights vary independently
 // of the larger crowns, leaving gaps into the woods and the gate opening.
 for(let i=0;i<64;i++){
  const seed=1700+i,station=-3.45-21.15*i/63;
  const depth=.67+.67*random(seed,10),h=.61+1.12*random(seed,30);
  const base=point(station,depth,ground);
  const tip=point(station+.15*(random(seed,12)-.5),depth,ground+h);
  if(i%2===0)stem(base,tip,.021);
  cluster(mix(base,tip,.54),i*.71,.38+.22*random(seed,67),seed,'bush');
  for(let k=0;k<5;k++){
   const t=.27+k*.17,yaw=i*1.37+k*2.40,r=.42+.21*random(seed,k+50);
   const p=mix(base,tip,t);
   p[0]+=.22*Math.cos(yaw);p[2]+=.22*Math.sin(yaw);
   tuft(p,yaw,r,seed+31*k,'bush');
  }
 }
 function batch(id,raw,color,role){
  const mesh=scene.pushRuntimeMesh('HOPE-ENTRANCE-WOODLAND-'+id,'trees',color,1,raw,false,false);
  Object.assign(mesh,{v13Tree:true,v14Tree:true,v13TreeRole:role,v51TreeNear:false,v50TreeConflictCandidate:false,v8Material:role==='wood'?6:5,hopeEntranceLeafProxy:role==='foliage'});
  return mesh.id;
 }
 const ids=[batch('STEMS',wood,'#665d4a','wood')];
 for(let i=0;i<leaves.length;i++)ids.push(batch('LEAF-'+i,leaves[i],colors[i],'foliage'));
 root.hopePhotoEntranceWoodland={
  sources:['p_0515_0039','p_0515_0043','p_0515_0071','p_0515_0075'],ground,meshIds:ids,
  crown:{id:'ENTRANCE-WOODLAND-FRINGE',near:false,conflict:false,sprays}
 };
 root.HopeCampusCanopies?.sync();
 scene.refresh();
})(window);
