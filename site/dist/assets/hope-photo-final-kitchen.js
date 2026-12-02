/* October kitchen and storage photographs constrain the visible apron,
   vent registers, soffit materials and the shape of the canopy framing. */
(function(root){
 'use strict';
 let report=null;
 const prefix='HOPE-PHOTO-FINAL-';
 function init(api){
  if(report)return report;
  if(!api?.meshes||!api.pushRuntimeMesh||!api.boxRaw)return null;
  const find=id=>api.meshes.find(o=>o.id===id&&!o.hidden&&!o.r28Retired&&o.raw?.length);
  function bounds(raw){
   const out=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
   for(let i=0;i<raw.length;i+=6)for(let axis=0;axis<3;axis++){
    out[axis]=Math.min(out[axis],raw[i+axis]);
    out[axis+3]=Math.max(out[axis+3],raw[i+axis]);
   }
   return out;
  }
  const color=o=>'#'+o.col.map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('');
  const created=[];
  function emit(name,raw,{cat='existing',col='#aba18a',material=21,roof=false,photoOnly=false}={}){
   const o=api.pushRuntimeMesh(prefix+name,cat,col,1,raw,roof,photoOnly);
   o.v8Material=material;
   o.hopePhotoFinalKitchen=true;
   created.push(o.id);
   return o;
  }
  const repairs={};

  // Red-brown rails and crosspieces under the blue canopy are visible from
  // the front and from the corner. Fit to the current three-post arrangement.
  const canopy=find('R28-KITCHEN-VERANDA-ROOF');
  const posts=['WEST','EAST'].map(side=>find('HOPE-PHOTO-KITCHEN-VERANDA-CORNER-'+side));
  posts.splice(1,0,find('HOPE-PHOTO-KITCHEN-VERANDA-MIDDLE-PIER'));
  if(canopy&&posts.every(Boolean)){
   const roof=bounds(canopy.raw),p=posts.map(o=>bounds(o.raw));
   const xs=p.map(b=>(b[0]+b[3])/2),z=p.reduce((v,b)=>v+((b[2]+b[5])/2),0)/p.length;
   const top=roof[1]-.003,underside=top-.055,wallZ=roof[5]-.09,lo=roof[0]+.06,hi=roof[3]-.06;
   if(xs[0]>lo&&xs[2]<hi&&z>roof[2]&&wallZ>z+.4&&p.every(b=>Math.abs(b[4]-roof[1])<.07)){
    const raw=[];
    for(const axisZ of [z,wallZ])raw.push(...api.boxRaw(lo,underside,axisZ-.025,hi,top,axisZ+.025));
    const rafters=[];
    for(let bay=0;bay<xs.length-1;bay++){
     const span=xs[bay+1]-xs[bay],spaces=Math.ceil(span/1.28);
     for(let j=1;j<spaces;j++){
      const x=xs[bay]+span*j/spaces;
      raw.push(...api.boxRaw(x-.021,top-.046,z-.025,x+.021,top,wallZ+.025));
      rafters.push(x);
     }
    }
    // The existing corner brackets are the end members. Add the common
    // crosspiece where the existing middle support meets the wall-side beam.
    const middle=xs[1];
    raw.push(...api.boxRaw(middle-.023,top-.052,z-.025,middle+.023,top,wallZ+.025));
    emit('KITCHEN-CANOPY-STEEL',raw,{col:'#75463d',material:9,roof:true});
    repairs.canopy={sources:['wa27_0020','wa27_0021','p_0515_0052'],outerAxis:z,wallAxis:wallZ,middlePost:middle,rafters};
   }
  }

  // Copy only actual downward sheet triangles so the grey soffit follows
  // the retained roof pitch and the blue exterior eave remains visible.
  const roof=find('R28-STORAGE-ROOF');
  if(roof){
   const raw=[];
   for(let i=0;i+17<roof.raw.length;i+=18){
    if(roof.raw[i+4]>-.8)continue;
    for(let k=0;k<18;k+=6){
     const [x,y,z,nx,ny,nz]=roof.raw.slice(i+k,i+k+6);
     raw.push(x,y-.002,z,nx,ny,nz);
    }
   }
   if(raw.length){
    emit('STORAGE-CORRUGATED-SOFFIT',raw,{cat:roof.cat,col:'#a3aaa2',material:3,roof:true,photoOnly:roof.photoOnly});
    repairs.storage={sources:['oct26_passage','oct26_storage_tank','oct26_storage_wide'],roof:roof.id,triangles:raw.length/18};
   }
  }

  // Both May frontage photographs show groups of crossed breeze blocks
  // immediately above the windows and door. Keep the retained lintels and
  // opening axes below this photographed level.
  const frontVentSpecs=[
   ['V49-STORAGE-WINDOW-L-UPPER',4],
   ['V49-STORAGE-DOOR-LINTEL',3],
   ['V49-STORAGE-WINDOW-R-UPPER',5]
  ];
  const frontVentParts=frontVentSpecs.map(([id,count])=>({source:find(id),count}));
  if(frontVentParts.every(o=>o.source)&&typeof api.addQuad==='function'){
   const bands=frontVentParts.map(o=>({...o,b:bounds(o.source.raw)}));
   const loY=2.265,hiY=2.48;
   if(bands.every(({b,count})=>b[3]-b[0]>count*.23&&b[1]<loY&&b[4]>hiY&&b[5]-b[2]>.15)){
    const lattice=[],details=[];
    for(const {source,count,b} of bands){
     const [x0,y0,z0,x1,y1,z1]=b;
     const cell=.245,width=cell*count,lo=(x0+x1-width)/2,hi=lo+width,masonry=[];
     const add=(a,lower,c,higher)=>masonry.push(...api.boxRaw(a,lower,z0,c,higher,z1));
     add(x0,y0,x1,loY);
     add(x0,hiY,x1,y1);
     add(x0,loY,lo,hiY);
     add(hi,loY,x1,hiY);
     emit('STORAGE-FRONT-VENTED-'+count,masonry,{col:color(source),material:source.v8Material??17}).v49Storage=true;
     source.hidden=true;
     const edge=.025,face=z0-.008,depth=.095,cy=(loY+hiY)/2;
     function crossbar(x0,y0,x1,y1){
      const len=Math.hypot(x1-x0,y1-y0),dx=(y0-y1)*.009/len,dy=(x1-x0)*.009/len;
      const poly=[[x0-dx,y0-dy],[x1-dx,y1-dy],[x1+dx,y1+dy],[x0+dx,y0+dy]];
      const front=poly.map(([x,y])=>[x,y,face]),back=poly.map(([x,y])=>[x,y,face+depth]);
      api.addQuad(lattice,...front.slice().reverse(),[0,0,-1]);
      api.addQuad(lattice,...back,[0,0,1]);
      for(let i=0;i<4;i++){
       const j=(i+1)%4,dx=front[j][0]-front[i][0],dy=front[j][1]-front[i][1],length=Math.hypot(dx,dy);
       api.addQuad(lattice,front[i],front[j],back[j],back[i],[dy/length,-dx/length,0]);
      }
     }
     lattice.push(...api.boxRaw(lo,loY,face,hi,loY+edge,face+depth));
     lattice.push(...api.boxRaw(lo,hiY-edge,face,hi,hiY,face+depth));
     for(let cellIndex=0;cellIndex<count;cellIndex++){
      const a=lo+cellIndex*cell,c=a+cell,cx=(a+c)/2;
      lattice.push(...api.boxRaw(a,loY+edge,face,a+edge,hiY-edge,face+depth));
      for(const [dx,dy] of [[-1,-1],[-1,1],[1,-1],[1,1]]){
       const px=cx+dx*(cell/2-edge),py=cy+dy*((hiY-loY)/2-edge);
       crossbar(px,py,cx+dx*.039,cy+dy*.035);
     }
      const ring=[[cx-.065,cy],[cx,cy-.061],[cx+.065,cy],[cx,cy+.061]];
      for(let j=0;j<ring.length;j++)crossbar(...ring[j],...ring[(j+1)%ring.length]);
     }
     lattice.push(...api.boxRaw(hi-edge,loY+edge,face,hi,hiY-edge,face+depth));
     details.push({source:source.id,cells:count,bounds:[lo,loY,face,hi,hiY,face+depth]});
    }
    emit('STORAGE-FRONT-BREEZE-BLOCKS',lattice,{col:'#90a887',material:2}).v49Storage=true;
    repairs.storageFront={sources:['p_0518_0040','p_0518_0042','p_0518_0045'],bands:details};
   }
  }

  // boxRaw has outward normals but clockwise face indices. Use outward
  // winding too so both sides of the new openings render consistently.
  function solidBox(...bounds){
   const raw=api.boxRaw(...bounds);
   for(let i=0;i<raw.length;i+=18){
    const second=raw.slice(i+6,i+12);
    raw.copyWithin(i+6,i+12,i+18);
    for(let j=0;j<6;j++)raw[i+12+j]=second[j];
   }
   return raw;
  }

  // WA0020 shows seven staggered courses of open brickwork on the front,
  // just above the veranda and inboard of the garden-side corner pier.
  const upperFront=find('R28-V47-KITCHEN-TOP-END-0');
  const cornerBay=find('R28-V36-KITCHEN-FRONT-WALL--4.92');
  if(upperFront && cornerBay && canopy){
   const cap=bounds(upperFront.raw), bay=bounds(cornerBay.raw), veranda=bounds(canopy.raw);
   const sill=veranda[4]+.015, head=cap[4]-.065;
   const right=bay[3]-.68, left=right-.72;
   if(bay[0]<left && cap[0]<bay[0] && Math.abs(cap[3]-bay[3])<.005 &&
      Math.abs(cap[1]-bay[4])<.005 && sill<bay[4] && head-sill>.25 && head<cap[4]){
    const raw=[], gaps=[];
    const add=(x0,y0,x1,y1)=>raw.push(...solidBox(x0,y0,bay[2],x1,y1,bay[5]));
    add(cap[0],cap[1],bay[0],cap[4]);
    add(bay[0],bay[1],bay[3],sill);
    add(bay[0],sill,left,head);
    add(right,sill,bay[3],head);
    add(bay[0],head,bay[3],cap[4]);
    const courses=7, pitch=(right-left)/3.5, clear=pitch*.46;
    for(let row=0;row<courses;row++){
     const y0=sill+(head-sill)*row/courses, y1=sill+(head-sill)*(row+1)/courses;
     const bedTop=y0+.008;
     add(left,y0,right,bedTop);
     let cursor=left;
     for(let j=0;j<3;j++){
      const center=left+pitch*(j+.5+(row%2)*.5);
      const x0=center-clear/2, x1=center+clear/2;
      add(cursor,bedTop,x0,y1);
      gaps.push([center,(bedTop+y1)/2]);
      cursor=x1;
     }
     add(cursor,bedTop,right,y1);
    }
    const wall=emit('KITCHEN-FRONT-HIGH-VENT',raw,{cat:cornerBay.cat,col:color(cornerBay),material:cornerBay.v8Material??17});
    cornerBay.hidden=true;
    upperFront.hidden=true;
    repairs.frontHighVent={sources:['wa27_0020'],mesh:wall.id,opening:[left,sill,right,head],
     depth:bay[5]-bay[2],courses,gaps};
   }
  }

  // May 0040/0042 show a level doorstep at the blue door, a projecting
  // concrete ramp down to the soil, and one intermediate tread on the right.
  const oldRamp=find('V49-STORAGE-ENTRANCE-RAMP');
  const oldStep=find('V49-STORAGE-FRONT-STEP');
  const storeFloor=find('R28-STORAGE-FLOOR');
  if(oldRamp && oldStep && storeFloor){
   const r=bounds(oldRamp.raw), s=bounds(oldStep.raw), f=bounds(storeFloor.raw);
   const grade=-.17, toe=s[2]-.78, landing=r[5]-.32;
   if(r[0]>s[0] && r[3]<s[3] && r[4]>f[4] && landing>f[2] && s[2]<f[2] && toe<s[2]){
    // Use the existing door axis, doorstep and porch levels. The lower
    // riser sits halfway between the modeled soil and the existing porch.
    const mid=(grade+f[4])/2,base=grade-.015,deck=grade+.008;
    const raw=[],lo=r[0],hi=r[3],end=r[5],top=r[4];
    const slope=(top-deck)/(landing-toe), mag=Math.hypot(1,slope);
    const face=(a,b,c,d,n)=>api.addQuad(raw,a,b,c,d,n);
    face([lo,deck,toe],[lo,top,landing],[hi,top,landing],[hi,deck,toe],[0,1/mag,-slope/mag]);
    face([lo,top,landing],[lo,top,end],[hi,top,end],[hi,top,landing],[0,1,0]);
    for(const [z0,z1,h0,h1] of [[toe,landing,deck,top],[landing,end,top,top]]){
     face([lo,base,z0],[lo,base,z1],[lo,h1,z1],[lo,h0,z0],[-1,0,0]);
     face([hi,base,z1],[hi,base,z0],[hi,h0,z0],[hi,h1,z1],[1,0,0]);
    }
    face([lo,base,toe],[lo,deck,toe],[hi,deck,toe],[hi,base,toe],[0,0,-1]);
    face([lo,base,end],[hi,base,end],[hi,top,end],[lo,top,end],[0,0,1]);
    face([lo,base,toe],[hi,base,toe],[hi,base,end],[lo,base,end],[0,-1,0]);
    const ramp=emit('STORAGE-ENTRY-RAMP',raw,{cat:oldRamp.cat,col:color(oldRamp),material:oldRamp.v8Material??2});
    const tread=emit('STORAGE-RIGHT-ENTRY-STEP',solidBox(hi,base,s[2],s[3],mid,f[2]),
     {cat:oldStep.cat,col:color(oldStep),material:oldStep.v8Material??2});
    // Close the exposed edge of the existing front porch down to grade on
    // each side of the wedge. The slab above remains exactly at its level.
    const edge=[];
    for(const [a,b] of [[f[0],lo],[hi,f[3]]]) edge.push(...solidBox(a,base,f[2],b,f[1],f[2]+.08));
    const apronEdge=emit('STORAGE-FRONT-PORCH-EDGE',edge,{cat:storeFloor.cat,col:color(storeFloor),material:storeFloor.v8Material??2});
    oldRamp.hidden=true;
    oldStep.hidden=true;
    repairs.storeApproach={sources:['p_0518_0040','p_0518_0042','p_0518_0045'],
     meshes:[ramp.id,tread.id,apronEdge.id],grade,toe,landing,doorZ:end,rampWidth:hi-lo,threshold:top,stepLevel:mid};
   }
  }

  // Folded lid edges, warm used steel and rough joined bases are visible
  // on both cooking vessels. Existing equipment positions are the datum.
  const lidNames=[1,2].map(i=>'R28-V41-KITCHEN-LID-'+i);
  const pots=[1,2].map(i=>find('R28-V41-KITCHEN-COOKING-VESSEL-'+i));
  const lids=lidNames.map(find);
  if(lids.every(Boolean)&&pots.every(Boolean)&&typeof api.addQuad==='function'){
   const dims=lids.map(o=>bounds(o.raw));
   if(dims.every(b=>b[3]-b[0]>.95&&b[3]-b[0]<1.25&&Math.abs(b[4]-b[1])<.0001)){
    for(let i=0;i<2;i++){
     const b=dims[i],cx=(b[0]+b[3])/2,cz=(b[2]+b[5])/2,r=(b[3]-b[0])/2,y=b[4],raw=[];
     const side=(angle,height)=>[cx+r*Math.cos(angle),height,cz+r*Math.sin(angle)];
     for(let k=0;k<32;k++){
      const a=k*Math.PI/16,c=(k+1)*Math.PI/16,angle=(a+c)/2;
      api.addQuad(raw,side(a,y),side(c,y),side(c,y-.022),side(a,y-.022),[Math.cos(angle),0,Math.sin(angle)]);
     }
     const rim=emit('KITCHEN-LID-FOLDED-EDGE-'+(i+1),raw,{cat:'details',col:i?'#797162':'#6d685d',material:9});
     rim.r28KitchenFurniture=true;
     lids[i].col=i?[.45,.41,.35]:[.38,.36,.32];
     lids[i].v8Material=31;
     pots[i].col=i?[.64,.65,.63]:[.59,.62,.62];
     pots[i].v8Material=9;
    }
    for(const o of api.meshes)if(!o.hidden&&/^R28-V41-KITCHEN-PLINTH-(?:LOBE|TOP|CONNECTOR)/.test(o.id))o.v8Material=21;
    repairs.cooking={sources:['oct26_kitchen_cooking','wa27_0022'],lids:lidNames,skin:'Dull used steel, folded 22 mm lid edge, mottled concrete base'};
   }
  }
  report={status:'Photo-informed visual details. Apron widths, vent openings, steel sections and lid edges are estimates.',created,repairs};
  root.hopePhotoFinalKitchen=report;
  if(created.length)api.refresh?.();
  return report;
 }
 root.HopePhotoFinalKitchen={init};
 if(root.hopePhotoCorrectionScene)init(root.hopePhotoCorrectionScene);
})(typeof window!=='undefined'?window:globalThis);
