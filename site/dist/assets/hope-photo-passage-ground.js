/* October photos 10–13: raised passage concrete, tapered courtyard apron,
   lower veranda end tread, narrow storage-side landing and RT02 support tie. Existing walking
   and building floor levels are retained; unmeasured edges are photo estimates. */
(function(root){'use strict';
 let report=null;
 function init(api){
  if(report)return report;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.addQuad)return {initialized:false};
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
  const plan=find('site-P_SLAB-V30-RETAINED'),veranda=find('EX-Averanda_floor'),store=find('R28-STORAGE-FLOOR'),wall=find('EX-Awall'),soil=find('site-P_CAMPUS'),post=find('V49-RT02-PASSAGE-PIPE-SUPPORT'),foot=find('V49-RT02-SUPPORT-FOOT');
  if(!plan||!veranda||!store||!wall||!soil||!post||!foot)return {initialized:false,reason:'Passage source surfaces unavailable'};
  const bounds=o=>{const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<o.raw.length;i+=6)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],o.raw[i+j]);hi[j]=Math.max(hi[j],o.raw[i+j]);}return {lo,hi};};
  const vb=bounds(veranda),sb=bounds(store),wb=bounds(wall),ground=bounds(soil).hi[1];
  function groundAt(x,z){
   let y=-Infinity;for(let i=0;i+17<soil.raw.length;i+=18){const [a,b,c]=[0,6,12].map(j=>Array.from(soil.raw.slice(i+j,i+j+3))),d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-12)continue;
    const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)y=Math.max(y,u*a[1]+v*b[1]+(1-u-v)*c[1]);
   }return y;
  }
  const pb=bounds(post),px=(pb.lo[0]+pb.hi[0])/2,pz=(pb.lo[2]+pb.hi[2])/2,padGround=groundAt(px,pz);
  if(!Number.isFinite(padGround))return {initialized:false,reason:'Pipe support is outside source ground'};
  // Boundary clipping can split the plan apron into extra triangles.
  // Match its footprint and total area so other slab groups stay intact.
  const kept=[],passage=[];
  for(let i=0;i+17<plan.raw.length;i+=18){const tri=Array.from(plan.raw.slice(i,i+18));
   if([0,6,12].every(j=>tri[j]>=wb.lo[0]-.004&&tri[j]<=wb.hi[0]+.004&&tri[j+2]>=6.39&&tri[j+2]<=8.51))passage.push(...tri);else kept.push(...tri);
  }
  if(passage.length<36||!kept.length)return {initialized:false,reason:'Independent passage plan triangles unavailable'};
  const old=bounds({raw:passage}),width=old.hi[2]-old.lo[2],level=old.hi[1],x0=old.lo[0],x1=old.hi[0],z0=sb.hi[2],z1=z0+width,outer=vb.lo[0];
  let area=0;
  for(let i=0;i<passage.length;i+=18){
   const dx1=passage[i+6]-passage[i],dz1=passage[i+8]-passage[i+2];
   const dx2=passage[i+12]-passage[i],dz2=passage[i+14]-passage[i+2];
   area+=Math.abs(dx1*dz2-dz1*dx2)/2;
  }
  if(Math.abs(area-width*(wb.hi[0]-wb.lo[0]))>.004||old.hi[1]-old.lo[1]>.001)
   return {initialized:false,reason:'Passage plan area or level differs'};
  if(z1>wb.lo[2]+.002||z1<vb.lo[2]||Math.abs(width-2.10)>.004||Math.abs(level+.002)>.004||outer>=x0)return {initialized:false,reason:'Passage anchors differ from expected clear gap'};
  const created=[],retired=[],surfaces=[],exposedEdges=[];
  const color=o=>'#'+o.col.map(n=>Math.round(Math.max(0,Math.min(1,n))*255).toString(16).padStart(2,'0')).join('');
  function emit(id,raw,col,material,cat='existing'){
   const o=api.pushRuntimeMesh(id,cat,col,1,raw,false,false);o.v8Material=material;o.hopePhotoPassageGround=true;
   if(cat==='existing')o.v14Building='A';created.push(id);return o;
  }
  function face(raw,points,desired){
   let p=points.map(q=>q.slice()),a=p[0],b=p[1],c=p[2],u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);
   if(len<1e-12)return;n=n.map(x=>x/len);if(desired&&n.reduce((s,x,i)=>s+x*desired[i],0)<0){p.reverse();n=n.map(x=>-x);}
   if(p.length===3)raw.push(...p[0],...n,...p[1],...n,...p[2],...n);else api.addQuad(raw,...p,n);
  }
  // A 7 mm chamfer resolves the plain infinitely thin plan edge without
  // adding a proud kerb. The broad upper walking plane keeps its exact Y.
  function slab(id,polygon,top,bottom,bevel=.007){
   const raw=[],cx=polygon.reduce((s,p)=>s+p[0],0)/polygon.length,cz=polygon.reduce((s,p)=>s+p[1],0)/polygon.length;
   const inner=polygon.map(([x,z])=>{const d=Math.hypot(x-cx,z-cz);return [x+(cx-x)*bevel/d,top,z+(cz-z)*bevel/d];}),edge=polygon.map(([x,z])=>[x,top-bevel,z]),base=polygon.map(([x,z])=>[x,bottom,z]);
   for(let i=0;i<polygon.length;i++){const j=(i+1)%polygon.length,mid=[(edge[i][0]+edge[j][0])/2-cx,0,(edge[i][2]+edge[j][2])/2-cz];
    face(raw,[[cx,top,cz],inner[i],inner[j]],[0,1,0]);face(raw,[inner[i],edge[i],edge[j],inner[j]],[0,1,0]);
    face(exposedEdges,[edge[i],base[i],base[j],edge[j]],mid);face(raw,[[cx,bottom,cz],base[j],base[i]],[0,-1,0]);
   }
   const surface=emit(id,raw,color(veranda),21);
   if(id==='HOPE-PHOTO-PASSAGE-RAISED-SLAB'){
    // Light enters this gap from the open ends. Use the retained high wall
    // and underside of the storage eave, not the displaced plan strip.
    const roof=find('R28-STORAGE-ROOF'),rear=find('R28-STORAGE-WALL-HIGH');
    if(roof&&rear){
     const wallZ=bounds(rear).hi[2],eaveZ=bounds(roof).hi[2];
     let start=Infinity,end=-Infinity,eaveY=Infinity;
     for(let i=0;i<roof.raw.length;i+=6){
      if(roof.raw[i+4]>-.8||roof.raw[i+2]<eaveZ-.001)continue;
      start=Math.min(start,roof.raw[i]);end=Math.max(end,roof.raw[i]);
      eaveY=Math.min(eaveY,roof.raw[i+1]);
     }
     if(start<end&&eaveY>top&&wallZ<eaveZ&&eaveZ<z1){
      surface.hopePassageEave=[start,end,eaveZ,eaveY];
     }
    }
    surface.col[0]=Math.min(1,surface.col[0]*1.18);
    surface.col[2]*=.85;
   }
   surfaces.push({id,polygon:polygon.map(p=>p.slice()),top,bottom,bevel});return raw;
  }
  const retained=emit('site-P_SLAB-HOPE-PHOTO-RETAINED',kept,color(plan),plan.v8Material??2,plan.cat);
  retained.hopePhotoPassageSource=plan.id;plan.hidden=true;retired.push(plan.id);
  // Preserve the inherited 2.10 m passage width and source top. The old plan
  // strip overlapped the replacement storage wall by 0.44 m; seat that strip
  // in the existing 2.16 m gap and extend its courtyard end to the known
  // veranda edge. The tapered tip is seen consistently in photos 11/12/13.
  const apronNear=z0-.22,apronFar=vb.lo[2]-.55;
  const polygon=[[outer,apronNear],[x0,z0],[x1,z0],[x1,z1],[x0,z1],[outer,apronFar]];
  slab('HOPE-PHOTO-PASSAGE-RAISED-SLAB',polygon,level,ground+.002);
  // The lower end tread occupies the small triangular space beside the
  // tapered apron. It stays below both retained walking planes; the 10 mm
  // joint avoids duplicate coplanar sides at the meeting concrete edges.
  const joint=.010,stepX=outer+(vb.lo[2]-joint-apronFar)/(z1-apronFar)*(x0-outer),stepTop=Math.max(ground+.07,level-.063);
  const step=[[outer,vb.lo[2]],[stepX,vb.lo[2]],[outer,apronFar+joint]];
  slab('HOPE-PHOTO-A-VERANDA-END-TREAD',step,stepTop,ground+.002,.006);
  // Photo12 shows a narrow lower concrete strip along the black storage
  // plinth. It joins the apron end without covering the brick/paint or
  // entering either building, and remains lower than the passage surface.
  const apronStartZ=x=>apronNear+(z0-apronNear)*(x-outer)/(x0-outer),lx0=sb.lo[0]-.34,lx1=sb.lo[0]-.006;
  const landing=[[lx0,sb.lo[2]+.10],[lx1,sb.lo[2]+.10],[lx1,apronStartZ(lx1)-.012],[lx0,apronStartZ(lx0)-.012]];
  slab('HOPE-PHOTO-STORAGE-LOWER-SIDE-LANDING',landing,ground+.085,ground+.002,.006);
  // The slab tops are lighter than the exposed faces against the dirt.
  const slabEdges=emit('HOPE-PHOTO-PASSAGE-EXPOSED-CONCRETE-EDGES',exposedEdges,'#907b62',21);
  // The photo12 support is seated in a small rounded concrete pad. Its old
  // square foot and pole started above the actual campus soil plane. Retain
  // the exact support axis and pipe-bearing top; extend only the bottom ring.
  const padTop=padGround+.055,postBottom=padTop-.003,postRaw=Array.from(post.raw);
  for(let i=0;i<postRaw.length;i+=6)if(Math.abs(postRaw[i+1]-pb.lo[1])<1e-5)postRaw[i+1]=postBottom;
  const pole=emit('HOPE-PHOTO-RT02-GROUND-SEATED-PIPE-SUPPORT',postRaw,color(post),post.v8Material??9,post.cat);pole.v17Rainwater=true;pole.v17Tank='RT02';
  const pad=[],sides=16,radius=.16,ring=[];
  for(let i=0;i<sides;i++){const angle=i*Math.PI*2/sides,r=radius+.013*Math.sin(i*1.9)+.006*Math.cos(i*2.31);
   ring.push([px+r*Math.cos(angle),padTop-.014-.005*Math.cos(i*1.24),pz+r*Math.sin(angle)]);}
  for(let i=0;i<sides;i++){const j=(i+1)%sides,a=ring[i],b=ring[j],ia=[px+(a[0]-px)*.80,padTop,pz+(a[2]-pz)*.80],ib=[px+(b[0]-px)*.80,padTop,pz+(b[2]-pz)*.80],baseA=[a[0],padGround+.001,a[2]],baseB=[b[0],padGround+.001,b[2]];
   face(pad,[[px,padTop,pz],ia,ib],[0,1,0]);face(pad,[ia,a,b,ib],[0,1,0]);face(pad,[a,baseA,baseB,b],[(a[0]+b[0])/2-px,0,(a[2]+b[2])/2-pz]);face(pad,[[px,padGround+.001,pz],baseB,baseA],[0,-1,0]);
  }
  emit('HOPE-PHOTO-RT02-ROUNDED-SUPPORT-PAD',pad,'#8e806d',21,foot.cat);post.hidden=true;foot.hidden=true;retired.push(post.id,foot.id);
  const route=root.hopeV52RT02Collector;
  let supportTie=null;
  if(route&&api.v17TubeRaw){
   // Two October views show a thin wire secured at the support with unequal
   // ends above the pipe. Keep the wire on the existing collector centreline.
   const junction=root.hopePhotoAVerandaRepair?.junction??route.junction;
   const dx=route.bridge[0]-junction[0],dz=route.bridge[2]-junction[2],length=Math.hypot(dx,dz);
   const cx=dx/length,cz=dz/length,centre=[px,route.support[1],pz],wireRadius=.0026,wrapRadius=.066;
   const at=(along,across,up)=>[px+cx*along-cz*across,centre[1]+up,pz+cz*along+cx*across];
   const loop=Array.from({length:21},(_,i)=>{
    const t=i/20,angle=t*2*Math.PI;
    return at(-.009+.018*t,wrapRadius*Math.sin(angle),wrapRadius*Math.cos(angle));
   });
   const points=[at(-.194,-.016,.233),at(-.115,-.012,.150),at(-.094,-.010,.111),at(-.030,0,.075),...loop,
    at(.031,.008,.085),at(.037,.003,.104),at(.072,-.008,.112),at(.142,-.017,.248),at(.178,-.015,.344)];
   const wire=emit('HOPE-PHOTO-RT02-SUPPORT-WIRE-TIE',api.v17TubeRaw(points,wireRadius,8),'#464944',9,post.cat);
   wire.v17Rainwater=true;wire.v17Tank='RT02';
   supportTie={id:wire.id,centre,wireRadius,wrapRadius,ends:[points[0],points.at(-1)],sources:['oct26_passage','oct26_storage_tank']};
  }
  report={initialized:true,sources:['oct26_a_corner','oct26_passage','oct26_storage_tank','oct26_storage_wide'],created,retired,surfaces,edgeMesh:slabEdges.id,
   sourcePassage:{bounds:old,top:level,width},passage:{clearGap:[sb.hi[2],wb.lo[2]],retainedWidth:width,oldZ:[old.lo[2],old.hi[2]],newZ:[z0,z1],outerApronX:outer},
   supportPad:{axis:[px,pz],ground:padGround,top:padTop,radius,postBottom,retainedPostTop:pb.hi[1]},supportTie,
   unchanged:{verandaWidth:vb.hi[0]-vb.lo[0],verandaTop:vb.hi[1],storageFloorTop:sb.hi[1],terrainTop:ground},
   status:'Photo-supported raised apron, tapered end and lower treads. Existing passage walking Y, measured veranda width, building floors and terrain are exact. The end taper, tread outline, landing width and edge bevel remain visual estimates, not surveyed access-design dimensions.'};
  root.hopePhotoPassageGround=report;api.refresh?.();return report;
 }
 root.HopePhotoPassageGround={init};if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
