/* The May views of Block B show open red steel frames and folded blue veranda
   trim, plus a dish mounted across the mint band on the garden end wall. */
(function(root){
 'use strict';
 function install(api){
  if(root.hopePhotoBVeranda)return root.hopePhotoBVeranda;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.addQuad||!api.boxRaw||!api.v17TubeRaw)return;
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&o.raw?.length);
  const roof=find('EX-Bveranda_roof'),slab=find('EX-Bveranda_floor'),wall=find('EX-Bwall');
  const band=find('V16-B-END-WALL-MINT-CROSS-FRAMES');
  const oldSteel=['EX-B-V23-CANOPY-TRANSVERSE-FRAMING','EX-B-V25-CANOPY-DIAGONAL-BRACKETS',...[0,1,2].map(i=>'EX-B-V9-EXPOSED-PURLIN-'+i)].map(find);
  const oldDish=['V49-B-SATELLITE-DISH','V49-B-SATELLITE-BRACKET'].map(find);
  const posts=api.meshes.filter(o=>!o.hidden&&o.id.startsWith('V9-B-THIN-VERANDA-POST-'));
  if(!roof||!slab||!wall||!band||oldSteel.some(o=>!o)||oldDish.some(o=>!o)||posts.length!==6)return;
  function bounds(mesh){
   const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],r=mesh.raw;
   for(let i=0;i<r.length;i+=6)for(let k=0;k<3;k++){b[k]=Math.min(b[k],r[i+k]);b[k+3]=Math.max(b[k+3],r[i+k]);}
   return b;
  }
  const soffit=find('EX-B-V9-CORRUGATED-VERANDA-SOFFIT');if(!soffit)return;
  const sheet=bounds(soffit),floor=bounds(slab),walls=bounds(wall),endZ=walls[5],outer=sheet[0],inner=walls[0];
  const nose=find('EX-Bveranda_nosing');
  const plan=find('site-P_SLAB-HOPE-PHOTO-RETAINED')||find('site-P_SLAB-V30-RETAINED');
  const underside=x=>sheet[1]+(sheet[4]-sheet[1])*(x-sheet[0])/(sheet[3]-sheet[0]);
  // Use the existing end-wall band itself to register the reflector vertically.
  const beamLevels=new Set(),r=band.raw;
  for(let i=0;i+17<r.length;i+=18){
   if(Math.min(r[i+2],r[i+8],r[i+14])<=endZ)continue;
   if(Math.max(r[i],r[i+6],r[i+12])-Math.min(r[i],r[i+6],r[i+12])<4)continue;
   for(const j of [1,7,13])beamLevels.add(r[i+j]);
  }
  if(beamLevels.size!==2)return;
  const bandCenter=[...beamLevels].reduce((a,b)=>a+b)/2;
  const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k);
  const unit=a=>mul(a,1/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const quad=(raw,a,b,c,d,n)=>api.addQuad(raw,a,b,c,d,n);
  const created=[],frames=[];
  function mesh(id,raw,color,roof,material=9){
   const o=api.pushRuntimeMesh('EX-B-PHOTO-'+id,'existing',color,1,raw,roof,false);
   o.v8Material=material;o.v14Building='B';created.push(o.id);return o;
  }
  function foldedFascia(){
   const original=find('EX-B-VERANDA-EDGES');
   if(!original)return null;
   const [x0,y0,z0,x1,y1,z1]=bounds(original),top=bounds(roof);
   const faceDepth=top[1]-y0;
   if(faceDepth<.06||faceDepth>.12||Math.abs(top[4]-y1)>.002)return null;
   // Preserve the existing visible blue edge. From below in WA0081 and
   // WA0084 its lower leg turns in behind that edge and ends in a short hem.
   // The two visible corners share mitered return vertices. No part
   // projects into the gutter or changes the roof slab outline.
   const returnWidth=.027,hemHeight=.012,slope=(y1-top[1])/(x1-x0);
   const crown=[[x1,y1,z0],[x0,top[1],z0],[x0,top[1],z1],[x1,y1,z1]];
   const foot=crown.map(([x,y,z])=>[x,y-faceDepth,z]);
   const inward=[[0,1],[1,1],[1,-1],[0,-1]];
   const fold=foot.map(([x,y,z],i)=>{
    const [dx,dz]=inward[i].map(n=>n*returnWidth);
    return [x+dx,y+slope*dx+.004,z+dz];
   });
   const hem=fold.map(([x,y,z])=>[x,y+hemHeight,z]);
   const face=[],returns=[];
   function panel(raw,points,outward){
    let [a,b,c,d]=points;
    let n=unit(cross(sub(b,a),sub(c,a)));
    if(n.reduce((sum,v,i)=>sum+v*outward[i],0)<0){[b,d]=[d,b];n=mul(n,-1);}
    quad(raw,a,b,c,d,n);
   }
   for(const [i,outward] of [[0,[0,0,-1]],[1,[-1,0,0]],[2,[0,0,1]]]){
    const j=i+1;
    panel(face,[crown[i],crown[j],foot[j],foot[i]],outward);
    panel(returns,[foot[i],foot[j],fold[j],fold[i]],[0,-1,0]);
    panel(returns,[fold[i],fold[j],hem[j],hem[i]],mul(outward,-1));
   }
   const skin=mesh('VERANDA-FASCIA-BLUE',face,'#23678e',true,original.v8Material??9);
   skin.col=original.col.slice();
   const rim=mesh('VERANDA-FASCIA-FOLDED-HEM',returns,'#253f50',true);
   original.hidden=true;
   return {old:original.id,face:skin.id,hem:rim.id,crown,foot,fold,returnWidth,hemHeight,
    sources:['p_0520_0081','p_0520_0084'],dimensionsEstimated:true};
  }
  const fascia=foldedFascia();
  function mainRoofVerge(){
   const source=find('EX-B-ROOF-EDGES'),soffit=find('EX-B-ROOF-SOFFIT');
   if(!source||!soffit)return null;
   const [x0,,z0,x1,,z1]=bounds(source),under=bounds(soffit);
   if([x0,z0,x1,z1].some((v,i)=>Math.abs(v-under[[0,2,3,5][i]])>.002))return null;
   const returnWidth=.034,hemHeight=.010,ends=[];
   for(const [z,towards] of [[z0,1],[z1,-1]]){
    const bottom=[x0,x1].map(x=>{
     let y=Infinity;
     for(let i=0;i<source.raw.length;i+=6){
      if(Math.abs(source.raw[i]-x)<.001&&Math.abs(source.raw[i+2]-z)<.001)y=Math.min(y,source.raw[i+1]);
     }
     return [x,y,z];
    });
    if(!bottom.every(p=>Number.isFinite(p[1])))return null;
    const fold=bottom.map(([x,y])=>[x,y,z+towards*returnWidth]);
    const hem=fold.map(([x,y,z])=>[x,y+hemHeight,z]);
    ends.push({z,towards,bottom,fold,hem});
   }
   // The high-resolution end views show a slim dark return below each
   // blue face. Use its existing lower edge so the roof silhouette stays exact.
   const raw=[];
   function panel(a,b,c,d,outward){
    let n=unit(cross(sub(b,a),sub(c,a)));
    if(n.reduce((sum,v,i)=>sum+v*outward[i],0)<0){[b,d]=[d,b];n=mul(n,-1);}
    quad(raw,a,b,c,d,n);
   }
   for(const {towards,bottom,fold,hem} of ends){
    panel(bottom[0],bottom[1],fold[1],fold[0],[0,-1,0]);
    panel(fold[0],fold[1],hem[1],hem[0],[0,0,towards]);
   }
   const returnMesh=mesh('MAIN-ROOF-VERGE-FOLDS',raw,'#294450',true,source.v8Material??9);
   return {source:source.id,mesh:returnMesh.id,ends,returnWidth,hemHeight,
    sources:['p_0518_0057','p_0520_0082','p_0520_0084'],dimensionsEstimated:true};
  }
  const mainVerge=mainRoofVerge();
  function gardenLanding(){
   if(!nose||!plan||!api.replaceMesh||!api.clipPolygon)return null;
   // In May 0056, 0081 and 0084 the last support stands on a lower
   // concrete landing. The riser is between that support and the last
   // doorway. The same lower slab wraps around the garden end wall.
   const stepZ=endZ-.50,top=floor[4],low=top-.13,edgeZ=endZ+.65;
   // In 0081 and 0084 the outside strip falls toward the last landing.
   // Keep the approach level at the doorway and at the previous post.
   const [outside,,startZ,wallFace]=floor;
   const previousPost=bounds(posts.at(-2));
   const gradeStartZ=previousPost[5]+.10,gradeEdgeX=outside+1.10,outerStepTop=low+.030;
   const retained=[];
   let clipped=0;
   for(let i=0;i+17<plan.raw.length;i+=18){
    const triangle=[0,6,12].map(offset=>Array.from(plan.raw.slice(i+offset,i+offset+6)));
    const overlap=triangle.some(([, , z])=>z>gradeStartZ);
    const underVeranda=triangle.every(([x,y,z])=>x>=outside&&x<=wallFace+.001&&Math.abs(y+.002)<.001&&z>=startZ-.001&&z<=endZ+.001);
    if(!overlap||!underVeranda){retained.push(...triangle.flat());continue;}
    const landingCut=api.clipPolygon(triangle,[[2,stepZ,true]]);
    let changed=landingCut.inside.length>=3;
    const keep=[];
    for(const beforeStep of landingCut.outside){
     const gradeCut=api.clipPolygon(beforeStep,[[2,gradeStartZ,true],[0,gradeEdgeX,false]]);
     changed ||= gradeCut.inside.length>=3;
     keep.push(...gradeCut.outside);
    }
    if(!changed){retained.push(...triangle.flat());continue;}
    clipped++;
    for(const p of keep)for(let j=1;j+1<p.length;j++)retained.push(...p[0],...p[j],...p[j+1]);
   }
   if(!clipped||!retained.length)return null;
   const bottom=bounds(nose)[1],returnX=walls[3]+.62;
   const a=[outside,top,startZ],b=[wallFace,top,startZ],c=[wallFace,top,stepZ];
   const d=[gradeEdgeX,top,stepZ],e=[outside,outerStepTop,stepZ],f=[outside,top,gradeStartZ];
   const g=[wallFace,top,gradeStartZ],h=[gradeEdgeX,top,gradeStartZ];
   const base=([x,,z])=>[x,bottom,z],raw=[];
   quad(raw,a,b,g,f,[0,1,0]);
   quad(raw,h,g,c,d,[0,1,0]);
   raw.push(...f,0,1,0,...h,0,1,0,...d,0,1,0);
   const slopeNormal=unit(cross(sub(e,f),sub(d,f)));
   raw.push(...f,...slopeNormal,...d,...slopeNormal,...e,...slopeNormal);
   quad(raw,base(e),base(c),base(b),base(a),[0,-1,0]);
   const outline=[a,b,c,d,e,f];
   for(let i=0;i<outline.length;i++){
    const p=outline[i],q=outline[(i+1)%outline.length],edge=sub(q,p);
    quad(raw,base(p),base(q),q,p,unit([edge[2],0,-edge[0]]));
   }
   const veranda=mesh('VERANDA-FLOOR',raw,'#aaa89c',false,slab.v8Material??21);
   const lowApron=mesh('VERANDA-GARDEN-LANDING',[
    ...api.boxRaw(floor[0],-.20,stepZ,floor[3],low,edgeZ),
    ...api.boxRaw(floor[3],-.20,endZ,returnX,low,edgeZ)
   ],'#aaa89c',false,slab.v8Material??21);
   // May 0081 and 0084 show an inset tread projecting toward the path.
   const tread={x0:floor[0]+.35,x1:floor[0]+1.55,y:low-.045,z1:edgeZ+.40};
   const lowerTread=mesh('VERANDA-GARDEN-TREAD',api.boxRaw(tread.x0,-.20,edgeZ-.005,tread.x1,tread.y,tread.z1),'#aaa89c',false,slab.v8Material??21);
   for(const o of [veranda,lowApron,lowerTread])o.col=[...slab.col];
   api.replaceMesh(plan,retained);
   delete plan.pickBounds;
   return {stepZ,top,low,edgeZ,returnX,clipped,planId:plan.id,retired:[slab,nose],gradeStartZ,gradeEdgeX,outerStepTop,tread};
  }
  const landing=gardenLanding();

  function classroomApproaches(){
   const veranda=find('EX-B-PHOTO-VERANDA-FLOOR'),old=find('EX-B-V30-RETAINED-SIDE-APRONS');
   const foundation=find('EX-Bfoundation'),soil=find('site-P_CAMPUS');
   const doors=[0,1,2].map(i=>find('EX-B-V21-FRONT-DOOR-'+i+'-MINT-REVEALS'));
   if(!landing||!veranda||!old||!soil||!foundation||doors.some(o=>!o))return null;
   const wallX=bounds(foundation)[0],outerX=floor[0],toeX=bounds(old)[0],ground=bounds(soil)[4];
   const toeY=ground+.016,stripX=outerX-(outerX-toeX)*.64,stripY=landing.low;
   // WA0063 shows one strip opposite each classroom. WA0081 and WA0084
   // show them crossing the lower exterior tread as well as the covered slab.
   // Register the narrow heads to the actual door reveals. Concrete widths,
   // the break of grade and the toe above the earth are visual estimates.
   const runs=doors.map((door,i)=>{
    const [,headY,lowZ,,,highZ]=bounds(door);
    return {door:door.id,z0:lowZ-.045,z1:i===2?landing.stepZ:highZ+.045,headY};
   });
   const retained=[];
   for(let i=0;i<veranda.raw.length;i+=18){
    const tri=[0,6,12].map(j=>Array.from(veranda.raw.slice(i+j,i+j+6)));
    const endFace=tri.every(p=>Math.abs(p[2]-landing.stepZ)<1e-5)&&Math.abs(tri[0][5])>.9;
    if(tri[0][4]<=.5&&!endFace){retained.push(...tri.flat());continue;}
    let parts=[tri];
    if(endFace)parts=api.clipPolygon(tri,[[0,wallX,false]]).outside;
    else for(const {z0,z1} of runs){
      parts=parts.flatMap(poly=>api.clipPolygon(poly,[[2,z0,true],[2,z1,false],[0,wallX,false]]).outside);
    }
    for(const poly of parts)for(let j=1;j+1<poly.length;j++){
     const [a,b,c]=[poly[0],poly[j],poly[j+1]];
     if(Math.hypot(...cross(sub(b,a),sub(c,a)))>1e-8)retained.push(...a,...b,...c);
    }
   }
   api.replaceMesh(veranda,retained);
   delete veranda.pickBounds;
   // Get the adjacent floor height from its two original garden grading
   // triangles so each ramp cheek joins the sloped end bay exactly.
   const gradeWidth=landing.gradeEdgeX-outerX,gradeLength=landing.stepZ-landing.gradeStartZ;
   const floorAt=(x,z)=>landing.top+(landing.outerStepTop-landing.top)*
    Math.max(0,(z-landing.gradeStartZ)/gradeLength-(x-outerX)/gradeWidth);
   const raw=[],tread=[];
   function panel(target,a,b,c,d,outward){
    for(const tri of [[a,b,c],[a,c,d]]){
     const n=cross(sub(tri[1],tri[0]),sub(tri[2],tri[0]));
     if(Math.hypot(...n)<1e-8)continue;
     if(n.reduce((s,v,j)=>s+v*outward[j],0)<0){tri.reverse();for(let j=0;j<3;j++)n[j]*=-1;}
     const normal=unit(n);for(const p of tri)target.push(...p,...normal);
    }
   }
   const outsideAt=x=>toeY+(landing.top-toeY)*(x-toeX)/(outerX-toeX);
   for(const {z0,z1,headY} of runs){
    const height=x=>x<=outerX?outsideAt(x):landing.top+(headY-landing.top)*(x-outerX)/(wallX-outerX);
    for(const [x0,x1] of [[toeX,outerX],[outerX,wallX]]){
     panel(raw,[x0,height(x0),z0],[x0,height(x0),z1],[x1,height(x1),z1],[x1,height(x1),z0],[0,1,0]);
    }
    panel(raw,[toeX,ground,z0],[toeX,ground,z1],[toeX,toeY,z1],[toeX,toeY,z0],[-1,0,0]);
    for(const z of [z0,z1]){
     const outward=[0,0,z===z0?-1:1];
     const adjacent=(x)=>z===landing.stepZ?landing.low:floorAt(x,z);
     const gradeBreak=outerX+gradeWidth*Math.max(0,(z-landing.gradeStartZ)/gradeLength);
     const segments=[[toeX,stripX,()=>ground],[stripX,outerX,()=>z===landing.stepZ?ground:stripY]];
     const xs=[outerX,...(gradeBreak>outerX&&gradeBreak<wallX?[gradeBreak]:[]),wallX];
     for(let j=1;j<xs.length;j++)segments.push([xs[j-1],xs[j],adjacent]);
     for(const [a,b,below] of segments)panel(raw,[a,below(a),z],[b,below(b),z],[b,height(b),z],[a,height(a),z],outward);
    }
   }
   // The foot strip runs between crossings. Leave the existing office
   // ramp, garden-end landing and its projecting lower tread untouched.
   let start=floor[2];
   for(const {z0,z1} of runs){
    panel(tread,[stripX,stripY,start],[stripX,stripY,z0],[outerX,stripY,z0],[outerX,stripY,start],[0,1,0]);
    panel(tread,[stripX,ground,start],[stripX,ground,z0],[stripX,stripY,z0],[stripX,stripY,start],[-1,0,0]);
    start=z1;
   }
   panel(tread,[stripX,ground,floor[2]],[stripX,stripY,floor[2]],[outerX,stripY,floor[2]],[outerX,ground,floor[2]],[0,0,-1]);
   const ramps=mesh('VERANDA-CLASSROOM-APPROACHES',raw,'#aaa89c',false,slab.v8Material??21);
   const strip=mesh('VERANDA-LOWER-FOOT-STRIP',tread,'#aaa89c',false,slab.v8Material??21);
   ramps.col=[...old.col];strip.col=[...slab.col];
   landing.retired.push(old);
   return {runs,wallX,outerX,toeX,toeY,stripX,stripY,ground,mesh:ramps.id,footStrip:strip.id,dimensionsEstimated:true,
    sources:['p_0520_0063','p_0520_0081','p_0520_0084']};
  }
  const approaches=classroomApproaches();

  function apronEdging(){
   const soil=find('site-P_CAMPUS');
   if(!landing||!soil)return null;
   // May 0081, 0082 and 0084 show low stones on the earth just outside the
   // slab edges. Leave a break at the projecting lower tread.
   const ground=bounds(soil)[4],verandaX=floor[0];
   const outer=approaches?.stripX??verandaX;
   const bands=[
    {start:[outer,landing.gradeStartZ-3.70],end:[outer,approaches?approaches.runs[2].z0-.12:landing.edgeZ-.13],out:[-1,0],width:.40,spacing:.25},
    ...(approaches?[{start:[verandaX,landing.stepZ+.08],end:[verandaX,landing.edgeZ-.13],out:[-1,0],width:.40,spacing:.25}]:[]),
    {start:[landing.tread.x1+.12,landing.edgeZ],end:[landing.returnX-.06,landing.edgeZ],out:[0,1],width:.33,spacing:.22}
   ];
   const colors=['#997959','#ac8b66','#b7946f'],rocks=colors.map(()=>[]);
   let seed=812605,stoneCount=0;
   function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
   for(const {start,end,out,width,spacing} of bands){
    const dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz);
    for(let row=0;row<2;row++){
     for(let offset=.12+row*spacing/2;offset<length-.12;offset+=spacing){
      if(random()<(row?.36:.12))continue;
      const along=offset+.045*(random()-.5),across=width*(.28+row*.46)+.029*(random()-.5);
      const x=start[0]+dx*along/length+out[0]*across;
      const z=start[1]+dz*along/length+out[1]*across;
      const radius=.047+.039*random(),angle=random()*Math.PI*2;
      const ring=Array.from({length:5},(_,i)=>{
       const a=angle+i*2*Math.PI/5,r=radius*(.78+.22*random());
       return [x+Math.cos(a)*r,ground-.006,z+Math.sin(a)*r];
      });
      const peak=[x+.018*(random()-.5),ground+.016+.033*random(),z+.018*(random()-.5)];
      const raw=rocks[Math.floor(random()*rocks.length)];
      for(let i=0;i<ring.length;i++){
       const a=ring[i],b=ring[(i+1)%ring.length],n=unit(cross(sub(peak,a),sub(b,a)));
       raw.push(...a,...n,...peak,...n,...b,...n);
      }
      stoneCount++;
     }
    }
   }
   const meshIds=rocks.map((raw,i)=>mesh('VERANDA-EDGE-FIELDSTONE-'+i,raw,colors[i],false,2).id);
   return {meshIds,bands,stoneCount,ground,dimensionsEstimated:true};
  }
  const edging=apronEdging();

  function bar(raw,a,b,width,height){
   const axis=unit(sub(b,a));
   const side=unit(cross(axis,Math.abs(axis[1])>.96?[1,0,0]:[0,1,0])),up=cross(axis,side);
   const offsets=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,h])=>add(mul(side,s*width/2),mul(up,h*height/2)));
   const p=offsets.map(v=>add(a,v)),q=offsets.map(v=>add(b,v));
   quad(raw,p[3],p[2],p[1],p[0],mul(axis,-1));quad(raw,...q,axis);
   for(let i=0;i<4;i++){const j=(i+1)%4;quad(raw,p[i],p[j],q[j],q[i],unit(add(offsets[i],offsets[j])));}
  }
  const steel=[],supports=[];
  const railDepth=.052,rafterDepth=.06;
  const upper=x=>underside(x)-railDepth-rafterDepth/2+.002;
  const runs=[];
  // Longitudinal rails carry the sheets across the six frames, including
  // the outermost bay that previously ended before the garden-side fascia.
  for(const x of [outer+.075,(outer+inner)/2,inner-.08]){
   const a=[x,underside(x)-railDepth/2,sheet[2]+.018],b=[a[0],a[1],sheet[5]-.018];
   bar(steel,a,b,.045,railDepth);runs.push([a,b]);
  }
  for(const post of posts){
   const box=bounds(post),x=(box[0]+box[3])/2,z=(box[2]+box[5])/2;
   // WA0056 and WA0084 show the lower chord tapering out at the
   // veranda post, two short vertical webs and a bearing at the wall.
   const wallX=inner+.016,lower=u=>upper(x)-.018+(u-x)/(wallX-x)*(upper(wallX)-.34-(upper(x)-.018));
   const end=[outer+.025,upper(outer+.025),z],atWall=[wallX,upper(wallX),z],atPost=[x,lower(x),z],lowWall=[wallX,lower(wallX),z];
   bar(steel,end,atWall,.05,rafterDepth);bar(steel,atPost,lowWall,.044,.042);
   const webX=[x+(wallX-x)*.40,x+(wallX-x)*.73,wallX-.015];
   for(const u of webX)bar(steel,[u,lower(u),z],[u,upper(u),z],.030,.034);
   const bearing=api.boxRaw(inner-.006,lower(inner)-.042,z-.065,inner+.018,upper(inner)+.024,z+.065);
   steel.push(...bearing);
   const foot=landing&&z>landing.stepZ?landing.low:floor[4],top=lower(x)-.021+.004,w=box[3]-box[0];
   supports.push(...api.boxRaw(x-w/2,foot,z-w/2,x+w/2,top,z+w/2));
   frames.push({x,z,foot,top,end,atWall,atPost,lowWall,webX,source:post.id});
  }
  // Give the grey sheet its sloped normal and a fold profile that runs
  // down the slope. Both renderers repeat it across the canopy in Z.
  const lowSkin=Array.from(soffit.raw),undersideNormal=unit([(sheet[4]-sheet[1])/(sheet[3]-sheet[0]),-1,0]);
  for(let i=0;i<lowSkin.length;i+=6){lowSkin[i+3]=undersideNormal[0];lowSkin[i+4]=undersideNormal[1];lowSkin[i+5]=0;}
  mesh('VERANDA-SHEET-UNDERSIDE',lowSkin,'#b8bab4',true,3).hopeClassroomSheet=7;
  mesh('VERANDA-TRUSSES-AND-RAILS',steel,'#6a3d39',true);
  mesh('VERANDAPOST-SLIM-STEEL',supports,'#31564b',false);

  // The near-frontal WA0059 image gives the width against the known wall span.
  // WA0068 and WA0084 show the oblique bowl and the single projecting feed arm.
  const width=(walls[3]-walls[0])*.111,height=width*1.08;
  const center=[walls[0]+(walls[3]-walls[0])*.082,bandCenter,endZ+.31];
  const yaw=-18*Math.PI/180,tilt=17*Math.PI/180,depth=.058;
  const normal=[Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)];
  const right=[Math.cos(yaw),0,-Math.sin(yaw)],up=cross(normal,right);
  const point=(u,v,w=0)=>add(center,add(mul(right,u),add(mul(up,v),mul(normal,w))));
  const bowlDepth=(u,v)=>depth*((2*u/width)**2+(2*v/height)**2);
  const face=(u,v,lift=0)=>point(u,v,bowlDepth(u,v)+lift);
  const bowl=[],rim=[],arms=[],cable=[],stamp=[],lettering=[],fasteners=[];
  const nseg=32;
  function vertex(raw,r,t,back){
   const u=r*width/2*Math.cos(t),v=r*height/2*Math.sin(t);
   const n=unit(add(normal,add(mul(right,-8*depth*u/width**2),mul(up,-8*depth*v/height**2))));
   raw.push(...face(u,v,back?-.008:0),...mul(n,back?-1:1));
  }
  for(let j=0;j<nseg;j++){
   const a=j*2*Math.PI/nseg,b=(j+1)*2*Math.PI/nseg;
   for(const back of [false,true]){
    for(let k=0;k<3;k++){
     const u=k/3,v=(k+1)/3;
     const triangles=k===0?[[[0,a],[v,a],[v,b]]]:[[[u,a],[v,a],[v,b]],[[u,a],[v,b],[u,b]]];
     for(const tri of triangles)for(const [rr,t] of (back?tri.reverse():tri))vertex(bowl,rr,t,back);
    }
   }
   rim.push(face(width/2*Math.cos(a),height/2*Math.sin(a),-.003));
  }
  rim.push(rim[0]);arms.push(...api.v17TubeRaw(rim,.006,5));
  // Wall plate, stand-off bracket, feed arm and small LNB. All offsets and
  // orientation are inferred; the photo shows the arm starting at the low lip.
  const plateX=center[0],plateY=bandCenter-.29;
  arms.push(...api.boxRaw(plateX-.047,plateY-.14,endZ+.005,plateX+.047,plateY+.105,endZ+.030));
  const anchor=[plateX,plateY-.09,endZ+.029],neck=point(0,-.10,-.095);
  bar(arms,anchor,neck,.035,.042);bar(arms,[plateX,plateY+.08,endZ+.029],neck,.029,.034);
  const stem=face(0,-height/2),feed=point(.105,-.16,.43);
  bar(arms,stem,feed,.027,.027);
  arms.push(...api.v17TubeRaw([feed,add(feed,mul(normal,-.07))],.034,10));
  const apex=point(.035,-height*.32,.23);
  const leadJoin=[plateX+.042,plateY+.03,endZ+.033];
  cable.push(...api.v17TubeRaw([add(feed,mul(right,.015)),apex,face(.035,-height*.49,.012),point(.01,-height*.55,-.06),add(neck,[.04,-.015,0]),leadJoin],.004,5));
  // WA0081 and WA0084 show the exposed lead rising over the mint beam to
  // the corner pier. Follow the visible stretch with an estimated sag.
  const wallLeadPath=[
   leadJoin,
   [plateX-.054,plateY+.073,endZ+.031],
   [plateX-.192,plateY+.173,endZ+.027],
   [plateX-.314,bandCenter+.063,endZ+.024],
   [walls[0]+.118,bandCenter+.421,endZ+.022]
  ];
  for(const [u,v] of [[-.085,-.04],[.085,-.04],[0,-.25]]){
   const base=face(u,v,.001);fasteners.push(...api.v17TubeRaw([base,add(base,mul(normal,.009))],.008,6));
  }
  // The small dark maker's plate is printed directly on the reflector. Its
  // letters follow the dish surface and require no additional image download.
  const badgeW=width*.62,badgeH=height*.145,badgeY=height*.13;
  const onBadge=(x,y,h)=>face((.5-x)*badgeW,(.5-y)*badgeH+badgeY,h);
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){
   const a=i/8,b=(i+1)/8,c=j/2,d=(j+1)/2;
   quad(stamp,onBadge(a,c,.0015),onBadge(b,c,.0015),onBadge(b,d,.0015),onBadge(a,d,.0015),normal);
  }
  const glyphs=[
   [[[.88,.12],[.32,.12],[.13,.33],[.13,.73],[.32,.89],[.88,.89]]],
   [[[.08,.90],[.45,.10],[.60,.10],[.94,.90]],[[.24,.60],[.79,.60]]],
   [[[.12,.90],[.12,.10],[.85,.90],[.85,.10]]],
   [[[.08,.90],[.45,.10],[.60,.10],[.94,.90]],[[.24,.60],[.79,.60]]],
   [[[.13,.10],[.13,.90],[.90,.90]]],
   [[[.16,.50],[.84,.50]],[[.50,.15],[.50,.84]]]
  ];
  glyphs.forEach((paths,i)=>{
   for(const path of paths)for(let j=1;j<path.length;j++){
    const map=([x,y])=>[(.045+(i+x+.10*(.5-y))*.152)*badgeW,(.14+y*.72)*badgeH];
    const a=map(path[j-1]),b=map(path[j]),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    const half=badgeH*.062,nx=-dy/len*half,ny=dx/len*half;
    const corner=(p,sign,cap)=>onBadge((p[0]+nx*sign+dx/len*cap)/badgeW,(p[1]+ny*sign+dy/len*cap)/badgeH,.003);
    quad(lettering,corner(a,-1,-half*.45),corner(b,-1,half*.45),corner(b,1,half*.45),corner(a,1,-half*.45),normal);
   }
  });
  mesh('DISH-REFLECTOR',bowl,'#c8c8c1',false);mesh('DISH-SUPPORT-AND-FEED',arms,'#837f70',false);
  mesh('DISH-LEAD-AND-FIXINGS',cable.concat(fasteners),'#554e42',false);
  const wallWire=[];
  const offsetLead=(p,d)=>[p[0]+d,p[1],p[2]];
  for(let i=1;i<wallLeadPath.length;i++){
   const a=wallLeadPath[i-1],b=wallLeadPath[i];
   quad(wallWire,offsetLead(a,-.004),offsetLead(a,.004),offsetLead(b,.004),offsetLead(b,-.004),[0,0,1]);
  }
  const wallLead=mesh('DISH-WALL-LEAD',wallWire,'#8c8570',false);
  mesh('DISH-PRINT',stamp,'#252724',false,0);mesh('DISH-LETTERING',lettering,'#e3e4de',false,0);
  const retired=[soffit,...posts,...oldSteel,...oldDish,...(landing?.retired||[])];for(const o of retired)o.hidden=true;
   const report={created,retired:[...retired.map(o=>o.id),...(fascia?[fascia.old]:[])],frames,runs,edging,approaches,fascia,mainVerge,dish:{center,width,height,normal,bandCenter,feed,wallLead:wallLead.id,wallLeadPath},
   landing:landing&&{stepZ:landing.stepZ,upperY:landing.top,lowerY:landing.low,endZ:landing.edgeZ,returnX:landing.returnX,clippedPlanTriangles:landing.clipped,retainedPlan:landing.planId,
    outerGrade:{startZ:landing.gradeStartZ,innerX:landing.gradeEdgeX,stepY:landing.outerStepTop,dimensionsEstimated:true}},
   sources:['p_0515_0056','p_0520_0059','p_0520_0068','p_0520_0081','p_0520_0082','p_0520_0084']};
  root.hopePhotoBVeranda=report;api.refresh?.();return report;
 }
 root.HopePhotoBVeranda={install};if(root.hopePhotoCorrectionScene)install(root.hopePhotoCorrectionScene);
})(window);
