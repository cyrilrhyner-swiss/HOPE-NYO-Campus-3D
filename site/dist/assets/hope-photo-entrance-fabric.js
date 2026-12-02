/* May 15 entrance 0043, checked against the oblique 0058. The sign occupies
   the first Block B-side fence span. Positions follow the model's retained
   entrance station. Cloth dimensions, folds and tie points are estimated.
   The two pier finishes use the separate concrete faces visible in 0039. */
(function(root){
 'use strict';
 const scene=root.hopePhotoCorrectionScene,boundary=root.hopeBoundaryGeometry?.get();
 if(!scene||!boundary||root.hopeEntranceFabric)return;
 const {meshes,pushRuntimeMesh,addQuad,replaceMesh,v17TubeRaw}=scene;
 const original=id=>meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
 const pier=original(boundary.piers.source),foot=original('HOPE-BOUNDARY-FENCE-PIER-BASES');
 const runIndex=boundary.fenceRuns.findIndex(r=>r.start[0]===boundary.entrance.b[0]&&r.start[1]===boundary.entrance.b[1]);
 if(!pier||!foot||runIndex<0||runIndex+1>=boundary.fenceRuns.length)return;
 const runs=boundary.fenceRuns.slice(runIndex,runIndex+2);
 const length=r=>Math.hypot(r.end[0]-r.start[0],r.end[1]-r.start[1]);
 const firstLength=length(runs[0]),postBatch=original('HOPE-BOUNDARY-FENCE-'+runs[0].handle+'-POSTS');
 const center=boundary.entrance.center,axis=boundary.entrance.b.map((v,i)=>(v-center[i])/2);
 const normal=(a,b,c)=>{
  const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],size=Math.hypot(...n);
  return n.map(k=>k/size);
 };
 // Follow the owner's two slightly different frontage bearings at the bend.
 function fence(station,y,outward){
  const along=station-boundary.entrance.clearWidth/2,index=along<=firstLength?0:1,run=runs[index],t=along-(index?firstLength:0);
  const len=length(run),ux=(run.end[0]-run.start[0])/len,uz=(run.end[1]-run.start[1])/len;
  return [run.start[0]+ux*t+uz*outward,y,run.start[1]+uz*t-ux*outward];
 }
 function batch(id,raw,color,material){
  const o=pushRuntimeMesh(id,'landscape',color,1,raw,false,false);
  o.v8Material=material;o.hopeBoundaryFence=true;return o;
 }
 // A blue intermediate post at the left tie is visible above the fabric. Move
 // the existing post within its own span, leaving the cadastral run untouched.
 if(postBatch){
  const oldStation=2+firstLength/Math.ceil(firstLength/3),target=3.94;
  const old=fence(oldStation,0,0),next=fence(target,0,0),raw=Array.from(postBatch.raw);
  let moved=0;
  for(let i=0;i<raw.length;i+=6)if(Math.hypot(raw[i]-old[0],raw[i+2]-old[2])<.07){
   raw[i]+=next[0]-old[0];raw[i+2]+=next[2]-old[2];if(raw[i+1]>1)raw[i+1]=2.03;moved++;
  }
  if(moved===36)replaceMesh(postBatch,raw);
 }
 const palette=["#e1e0d3","#d7d6cb","#d3d1c5","#cdcbc1","#d0c3b3","#c2c1b5","#bbb5a9","#caa78e","#a29f96","#898177","#605750"],rows=["9aaaa9999999999aaa963566665689999999aaa8","5899aaaaaaaaaaaaaa9aaaaaa9aa988888888332","2888368999986333002332358615886686861323","1887900253339886688868989993135666513313","1695793001321115555633565688653555135122","1299069530013888886888888635665555651132","89aa936836100115663866556332233355862233","3669aa8aaa685663233353223339aaaaaaaaaaa6","12239a8279714766668642111126544444101223","11053aa7479a7777777977777777777777013323","1125239920269a84446444447774444462223223","1151825992001389986332111212202311133223","12328904a9600013565542211010032121252123","1256288089986136466866202321521324666653","899998a929998000330000024225134234455500","8999aaaaaaaaaa99999a99999998988999998665"],nx=rows[0].length,ny=rows.length;
 const panels=palette.map(()=>[]),rear=[],ties=[];
 const left=4.01,right=6.17;
 function fabric(u,v,back=false){
  const sag=Math.sin(Math.PI*u),station=left+(right-left)*u+.022*v*Math.sin(u*Math.PI);
  const top=1.56-.034*u-.039*sag,bottom=.69-.025*u-.027*sag;
  const ripple=Math.sin(9.2*u-3.4*v)*.039+Math.sin(16*u+1.6*v)*.015;
  const bulge=sag*(.045+ripple*(.65+.35*Math.sin(Math.PI*v)));
  return fence(station,top+(bottom-top)*v,.049+bulge-(back?.006:0));
 }
 const rect=[fabric(0,0)[0],1/(fabric(1,0)[0]-fabric(0,0)[0]),.655,1/(1.56-.655)];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const a=fabric(i/nx,j/ny),b=fabric((i+1)/nx,j/ny),c=fabric((i+1)/nx,(j+1)/ny),d=fabric(i/nx,(j+1)/ny);
  addQuad(panels[parseInt(rows[j][i],16)],a,b,c,d,normal(a,b,c));
 }
 // The back faces the campus. Its unprinted colour is indicative; only the
 // road-facing artwork is registered from the photograph.
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const a=fabric(i/nx,j/ny,true),b=fabric(i/nx,(j+1)/ny,true),c=fabric((i+1)/nx,(j+1)/ny,true),d=fabric((i+1)/nx,j/ny,true);
  addQuad(rear,a,b,c,d,normal(a,b,c));
 }
 for(let i=0;i<panels.length;i++)if(panels[i].length){
  const o=batch('HOPE-PHOTO-ENTRANCE-SCHOOL-SIGN-'+i,panels[i],palette[i],0);
  o.hopeEntrancePrint={key:'entryBanner',mode:5,rect};
 }
 batch('HOPE-PHOTO-ENTRANCE-SIGN-REVERSE',rear,'#d7d1bd',0);
 for(const u of [0,1])for(const v of [0,1]){
  const a=fabric(u,v),b=fence(u?right+.05:3.94,a[1]+(v?-.025:.025),.007);
  ties.push(...v17TubeRaw([a,b],.007,5));
 }
 batch('HOPE-PHOTO-ENTRANCE-SIGN-TIES',ties,'#695c48',0);
 // Exchange the square oversailing sleeves for continuous stained concrete
 // faces. Keep the same centre lines, clear width, top level and exposed steel.
 const pierColors=[["#cfa869","#e0b97c","#e2bf85","#e7ca96","#e3cfaa","#e4d2b2","#deccae","#d3c4a8"],["#9a7e62","#b59062","#cba874","#d5b27e","#d5ba8f","#dcc69f","#d9c9a8","#dccfaf"]],stops=[-.25,.105,.215,.335,.51,.81,1.15,1.60,2.04];
 const halfWidth=boundary.piers.width/2,halfDepth=boundary.piers.depth/2,chamfer=.009;
 const ring=[[-halfWidth+chamfer,-halfDepth],[-halfWidth,-halfDepth+chamfer],[-halfWidth,halfDepth-chamfer],[-halfWidth+chamfer,halfDepth],[halfWidth-chamfer,halfDepth],[halfWidth,halfDepth-chamfer],[halfWidth,-halfDepth+chamfer],[halfWidth-chamfer,-halfDepth]];
 const caps=[];
 for(const [p,centre] of boundary.piers.centers.entries()){
  const walls=pierColors[p].map(()=>[]);
  const world=(xy,y)=>[centre[0]+axis[0]*xy[0]-axis[1]*xy[1],y,centre[1]+axis[1]*xy[0]+axis[0]*xy[1]];
  const level=(j,i)=>stops[j]+(j>0&&j<stops.length-1?.019*Math.sin(i*1.84+j*.71+p):0);
  for(let i=0;i<ring.length;i++){
   const k=(i+1)%ring.length;
   for(let j=0;j<walls.length;j++){
    const a=world(ring[k],level(j,k)),b=world(ring[k],level(j+1,k)),c=world(ring[i],level(j+1,i)),d=world(ring[i],level(j,i));
    const n=normal(a,b,c);addQuad(walls[j],a,b,c,d,n);
   }
   // Reuse the original pair of top and bottom caps with softened arrises.
   for(const [y,up] of [[2.04,true],[-.25,false]]){
    const a=world([0,0],y),b=world(ring[up?i:k],y),c=world(ring[up?k:i],y);
    caps.push(...a,0,up?1:-1,0,...b,0,up?1:-1,0,...c,0,up?1:-1,0);
   }
  }
  for(let j=0;j<walls.length;j++){
   const o=(p===0&&j===0)?foot:batch('HOPE-PHOTO-ENTRANCE-PIER-'+p+'-'+j,walls[j],pierColors[p][j],2);
   if(o===foot){replaceMesh(o,walls[j]);const rgb=parseInt(pierColors[p][j].slice(1),16);o.col=[rgb>>16,(rgb>>8)&255,rgb&255].map(c=>c/255);}
   o.hopeEntrancePrint={key:p?'entryPierClassroom':'entryPierWoodland',mode:3,rect:[...centre,1/2.04,2.04]};
  }
 }
 replaceMesh(pier,caps);
 root.hopeEntranceFabric={sources:['p_0515_0043','p_0515_0058','p_0515_0039'],sign:{stations:[left,right],approximateSize:[right-left,.86]},pierCenters:boundary.piers.centers};
 scene.refresh();
})(window);
